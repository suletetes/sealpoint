import { kvs } from '@forge/kvs';
import { requireActor, viewerKey } from './lib/identity';
import { sealFingerprint } from './lib/hash';
import { readSeal, writeSeal, DRAFT_PREFIX } from './lib/kvs';
import { assertReadable } from './lib/access';
import { collectFromGraph, observeEvidence, invalidateEvidence } from './evidence';
import { compareEvidence, summaryLine } from './lib/diff';
import { setCorrelation, newCorrelationId, emit } from './lib/log';

function identifiers(payload, context) {
  const pageId = String(payload.pageId || context.extension?.content?.id || '').trim();
  const decisionId = String(payload.decisionId || `decision-${pageId}`).trim();
  const cloudId = String(payload.cloudId || context.cloudId || '').trim();
  return { pageId, decisionId, cloudId };
}

function decisionRecord({ pageId, decisionId, statement, evidence, actor, version, previousVersion }) {
  const sealedAt = new Date().toISOString();
  const record = {
    schemaVersion: 1,
    decisionId,
    pageId,
    statement: String(statement || '').slice(0, 500),
    sealedAt,
    // FR-05 sealer identity + FR-17/17a non-reversible viewer key. Both live in
    // the encrypted canonical seal; only the viewer key reaches the KVS index.
    sealerAccountId: actor,
    sealerViewerKey: viewerKey(actor),
    evidence: (evidence || []).map((item) => ({
      ari: item.ari,
      type: item.type,
      label: item.label,
      url: item.url,
      sealedState: item.sealedState,
      check: item.check,
    })),
    version,
    previousVersion: previousVersion || null,
    supersededBy: null,
  };
  record.hash = sealFingerprint(record);
  return record;
}

async function draftStatement(pageId) {
  try {
    const draft = await kvs.get(`${DRAFT_PREFIX}${pageId}`);
    return String(draft?.statement ?? '').trim();
  } catch (error) {
    return '';
  }
}

/** WRITES ONLY from a resolver-driven UI action, never from an action/MCP tool. */
export async function sealDecision(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const ids = identifiers(payload, context);
  await assertReadable(ids.pageId);

  const existing = await readSeal(ids.pageId, ids.decisionId);
  if (existing && !payload.force) {
    return { status: 'sealed', idempotent: true, ...existing };
  }

  const assembled = await collectFromGraph(
    { pageId: ids.pageId, cloudId: ids.cloudId },
    context,
  );
  if (!assembled.ok) {
    return {
      status: 'refused',
      reason: assembled.reason || 'Evidence could not be assembled from Teamwork Graph',
      notes: assembled.notes || [],
      sealCreated: false,
    };
  }

  // FR-01: the decision statement is required. Prefer an explicit payload,
  // then a previously recorded draft, then an existing seal (force re-seal).
  let statement = String(payload.statement ?? '').trim();
  if (!statement) statement = await draftStatement(ids.pageId);
  if (!statement) statement = String(existing?.statement ?? '').trim();
  if (!statement) {
    return { status: 'refused', reason: 'A decision statement is required.', sealCreated: false };
  }

  const record = decisionRecord({
    pageId: ids.pageId,
    decisionId: ids.decisionId,
    statement,
    evidence: assembled.evidence,
    actor,
    version: existing ? existing.version + 1 : 1,
    previousVersion: existing ? existing.decisionId : null,
  });
  await writeSeal(record, { isUpdate: Boolean(existing) });
  invalidateEvidence(record.pageId, record.decisionId); // NFR-01
  return { status: 'sealed', idempotent: false, ...record, notes: assembled.notes };
}

/** Shared read-only evaluation used by the panel, the agent and MCP. */
export async function evaluateRecord(record) {
  if (!record) return { status: 'unsealed', summary: 'No seal exists for this decision.' };
  const observations = await observeEvidence(record.evidence);
  const comparison = compareEvidence(record.evidence, observations);
  return {
    ...comparison,
    summary: summaryLine(comparison),
    decisionId: record.decisionId,
    pageId: record.pageId,
    sealedAt: record.sealedAt,
    version: record.version,
    supersededBy: record.supersededBy || null,
  };
}

export async function checkDecision(payload = {}, context = {}) {
  const startedAt = Date.now();
  const actor = requireActor(context, payload.context);
  const ids = identifiers(payload, context);
  setCorrelation(newCorrelationId());
  await assertReadable(ids.pageId);
  const record = await readSeal(ids.pageId, ids.decisionId);
  if (!record) {
    return { status: 'unsealed', summary: 'No seal exists for this decision.' };
  }
  const observations = await observeEvidence(record.evidence);
  const comparison = compareEvidence(record.evidence, observations);
  emit({ event: 'check.result', decisionId: record.decisionId, outcome: comparison.status, changed: comparison.changedCount, unknown: comparison.unknownCount, total: comparison.total, durationMs: Date.now() - startedAt });
  return {
    ...comparison,
    summary: summaryLine(comparison),
    decisionId: record.decisionId,
    pageId: record.pageId,
    statement: record.statement,
    sealedAt: record.sealedAt,
    version: record.version,
    supersededBy: record.supersededBy || null,
    actorViewerKey: viewerKey(actor),
  };
}

/** FR-07: walk `supersededBy`, up to 20 links; historical, same page. */
export async function supersessionChain(record, max = 20) {
  const chain = [];
  let current = record;
  const seen = new Set();
  while (current && chain.length < max) {
    const id = current.decisionId;
    if (seen.has(id)) break;
    seen.add(id);
    chain.push({ decisionId: id, version: current.version, sealedAt: current.sealedAt, supersededBy: current.supersededBy || null });
    if (!current.supersededBy) break;
    const next = await readSeal(current.pageId, current.supersededBy);
    if (!next) break;
    current = next;
  }
  return chain;
}

/** Marks a decision as historical without deleting its seal. */
export async function supersedeDecision(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const ids = identifiers(payload, context);
  await assertReadable(ids.pageId);
  const existing = await readSeal(ids.pageId, ids.decisionId);
  if (!existing) return { status: 'refused', reason: 'No seal exists to supersede.' };
  const successor = String(payload.supersededBy || '').trim();
  if (!successor || successor === ids.decisionId) {
    return { status: 'refused', reason: 'A different successor decision id is required.' };
  }
  const record = {
    ...existing,
    supersededBy: successor,
    version: existing.version + 1,
    previousVersion: ids.decisionId,
    supersededAt: new Date().toISOString(),
    supersededViewerKey: viewerKey(actor),
  };
  await writeSeal(record, { isUpdate: true });
  return { status: 'superseded', ...record };
}

export async function reconfirmDecision(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const ids = identifiers(payload, context);
  await assertReadable(ids.pageId);
  const existing = await readSeal(ids.pageId, ids.decisionId);
  if (!existing) return { status: 'refused', reason: 'No seal exists to re-confirm.' };
  if (existing.supersededBy) return { status: 'refused', reason: 'This decision is superseded and historical.' };

  // FR-12: re-confirmation writes a NEW sealed version and retains the prior
  // seal. Re-assemble current evidence so the new version reflects current
  // state; never silently overwrite.
  const assembled = await collectFromGraph(
    { pageId: ids.pageId, cloudId: ids.cloudId, decisionId: ids.decisionId },
    context,
  );
  if (!assembled.ok) {
    return { status: 'refused', reason: assembled.reason || 'Evidence could not be re-assembled', notes: assembled.notes || [] };
  }

  const record = decisionRecord({
    pageId: ids.pageId,
    decisionId: ids.decisionId,
    statement: payload.statement || existing.statement,
    evidence: assembled.evidence,
    actor,
    version: existing.version + 1,
    previousVersion: ids.decisionId,
  });
  await writeSeal(record, { isUpdate: true });
  invalidateEvidence(record.pageId, record.decisionId); // NFR-01
  return { status: 'reconfirmed', ...record, notes: assembled.notes };
}
