import { requireActor } from './lib/identity';
import { canReadPage } from './lib/access';
import { readSeal, listViewerStubs } from './lib/kvs';
import { evaluateRecord, supersessionChain } from './decision';

function pageIdFrom(payload, context) {
  // FR-17: deterministic server context wins; a typed pageId is a hint only.
  return String(
    context?.extension?.content?.id
      || payload?.context?.extension?.content?.id
      || payload?.pageId
      || '',
  ).trim();
}

/** App-owned DTO only: no ARIs, source URLs, hashes or raw graph nodes. */
function dto(record, evaluation) {
  return {
    decisionId: record.decisionId,
    pageId: record.pageId,
    status: evaluation?.status || 'sealed',
    version: record.version,
    sealedAt: record.sealedAt,
    summary: evaluation?.summary || null,
    items: (evaluation?.rows || []).map((row) => ({
      label: row.label,
      status: row.status,
      reason: row.reason,
    })),
  };
}

export async function getDecision(payload = {}, context = {}) {
  requireActor(context, payload.context);
  const pageId = pageIdFrom(payload, context);
  if (!(await canReadPage(pageId))) return { decisions: [], summary: 'No visible decision found.' };
  const decisionId = String(payload.decisionId || `decision-${pageId}`);
  const record = await readSeal(pageId, decisionId);
  if (!record) return { decisions: [], summary: 'No decision record found.' };
  return {
    decisions: [{
      ...dto(record),
      statement: record.statement,
      // App-owned DTO only (FR-16/T6.5): label + type. No sealedState, no
      // keyed hashes, no account identifiers, no ARIs, no source URLs.
      sealedItems: record.evidence.map((item) => ({
        label: item.label,
        type: item.type,
      })),
      supersededBy: record.supersededBy || null,
      // FR-07: chain of up to 20 links, historical.
      supersessionChain: await supersessionChain(record),
    }],
    summary: `Decision ${record.decisionId} is sealed with ${record.evidence.length} evidence objects.`,
  };
}

export async function listUnsupportedDecisions(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const stubs = await listViewerStubs(actor);
  const decisions = [];
  let partialCount = 0;

  for (const stub of stubs) {
    if (!(await canReadPage(stub.pageId))) continue;
    const record = await readSeal(stub.pageId, stub.decisionId);
    if (!record || record.supersededBy) continue;
    if (payload.projectKey && !String(record.statement || '').includes(String(payload.projectKey))) continue;
    const evaluation = await evaluateRecord(record);
    if (evaluation.status === 'partial') partialCount += 1;
    if (evaluation.status === 'unsupported') decisions.push(dto(record, evaluation));
  }

  const unsupported = decisions.length;
  const note = partialCount
    ? ` ${partialCount} decision(s) could not be fully checked and are not counted.`
    : '';
  return {
    decisions,
    summary: unsupported
      ? `${unsupported} decision(s) unsupported.${note}`
      : `No unsupported decisions found.${note}`,
  };
}

export async function verifyDecision(payload = {}, context = {}) {
  requireActor(context, payload.context);
  const pageId = pageIdFrom(payload, context);
  if (!(await canReadPage(pageId))) {
    return { decisions: [], summary: 'The current user cannot read this decision.' };
  }
  const decisionId = String(payload.decisionId || `decision-${pageId}`);
  const record = await readSeal(pageId, decisionId);
  if (!record) return { decisions: [], summary: 'No decision record found.' };
  const evaluation = await evaluateRecord(record);
  return { decisions: [dto(record, evaluation)], summary: evaluation.summary };
}
