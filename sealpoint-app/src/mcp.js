// rovo:mcp external surface. task T6.5 + req FR-16: MINIMAL app-owned DTO.
// Nothing else. No statement, evidence label/URL/ARI/hash/sealedState/account,
// no raw graph, no reasons-with-state. `rovo:agent` has richer actions; this
// module references SEPARATE `mcp-*` actions (Rovo exposes actions as tools;
// a tool's output is whatever its function returns) so agent output cannot
// leak into external MCP.
import { requireActor } from './lib/identity';
import { canReadPage } from './lib/access';
import { readSeal, listViewerStubs } from './lib/kvs';
import { evaluateRecord } from './decision';

function pageIdFrom(payload, context) {
  return String(
    context?.extension?.content?.id
      || payload?.context?.extension?.content?.id
      || payload?.pageId
      || '',
  ).trim();
}

function decisionIdFor(payload, pageId) {
  return String(payload.decisionId || `decision-${pageId}`);
}

// Minimal app-owned DTO. ONLY {decisionId, status, pageId}.
function mcpMinimal(record, status) {
  return {
    decisionId: record.decisionId,
    status: status || (record.supersededBy ? 'superseded' : 'sealed'),
    pageId: record.pageId,
  };
}

export async function mcpGetDecision(payload = {}, context = {}) {
  requireActor(context, payload.context);
  const pageId = pageIdFrom(payload, context);
  if (!(await canReadPage(pageId))) return { decisions: [] };
  const record = await readSeal(pageId, decisionIdFor(payload, pageId));
  if (!record) return { decisions: [] };
  return { decisions: [mcpMinimal(record)] };
}

export async function mcpVerifyDecision(payload = {}, context = {}) {
  requireActor(context, payload.context);
  const pageId = pageIdFrom(payload, context);
  if (!(await canReadPage(pageId))) return { decisions: [] };
  const record = await readSeal(pageId, decisionIdFor(payload, pageId));
  if (!record) return { decisions: [] };
  const evaluation = await evaluateRecord(record);
  return { decisions: [mcpMinimal(record, evaluation?.status || 'sealed')] };
}

export async function mcpListUnsupportedDecisions(payload = {}, context = {}) {
  const actor = requireActor(context, payload.context);
  const stubs = await listViewerStubs(actor);
  const decisions = [];
  for (const stub of stubs) {
    if (!(await canReadPage(stub.pageId))) continue;
    const record = await readSeal(stub.pageId, stub.decisionId);
    if (!record || record.supersededBy) continue;
    const evaluation = await evaluateRecord(record);
    if (evaluation.status === 'unsupported') decisions.push(mcpMinimal(record, 'unsupported'));
  }
  return { decisions };
}
