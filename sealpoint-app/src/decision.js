import { requireActor, viewerKey } from './lib/identity';
import { sealFingerprint } from './lib/hash';
import { readSeal, writeSeal } from './lib/kvs';
import { assertReadable } from './lib/access';
import { collectFromGraph, observeEvidence } from './evidence';
import { compareEvidence, summaryLine } from './lib/diff';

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
    sealedViewerKey: viewerKey(actor),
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

  const record = decisionRecord({
    pageId: ids.pageId,
    decisionId: ids.decisionId,
    statement: payload.statement,
    evidence: assembled.evidence,
    actor,
    version: existing ? existing.version + 1 : 1,
    previousVersion: existing ? existing.decisionId : null,
  });
  await writeSeal(record, { isUpdate: Boolean(existing) });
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
  const actor = requireActor(context, payload.context);
  const ids = identifiers(payload, context);
  await assertReadable(ids.pageId);
  const record = await readSeal(ids.pageId, ids.decisionId);
  if (!record) {
    return { status: 'unsealed', summary: 'No seal exists for this decision.' };
  }
  const observations = await observeEvidence(record.evidence);
  const comparison = compareEvidence(record.evidence, observations);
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

  const record = decisionRecord({
    pageId: ids.pageId,
    decisionId: ids.decisionId,
    statement: payload.statement || existing.statement,
    evidence: existing.evidence,
    actor,
    version: existing.version + 1,
    previousVersion: ids.decisionId,
  });
  await writeSeal(record, { isUpdate: true });
  return { status: 'reconfirmed', ...record };
}
