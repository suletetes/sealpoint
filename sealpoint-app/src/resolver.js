import { kvs } from '@forge/kvs';
import { requireActor, viewerKey } from './lib/identity';
import { readSeal, DRAFT_PREFIX } from './lib/kvs';
import { canReadPage } from './lib/access';
import { collectFromGraph } from './evidence';
import { sealDecision, checkDecision, reconfirmDecision, supersedeDecision } from './decision';
import { loadSample, removeSample } from './sample';
import { simulateChange } from './demo';

function draftKey(pageId) {
  return `${DRAFT_PREFIX}${pageId}`;
}

function ids(payload, context) {
  return {
    pageId: String(payload.pageId || context.extension?.content?.id || '').trim(),
    decisionId: String(payload.decisionId || `decision-${pageIdFrom(payload, context)}`).trim(),
    cloudId: String(payload.cloudId || context.cloudId || '').trim(),
  };
}

function pageIdFrom(payload, context) {
  // Deterministic product context wins over any LLM/user-typed identifier.
  return String(context?.extension?.content?.id || payload.pageId || '').trim();
}

/** Single UI resolver. All writes are explicit, user-initiated actions. */
export async function main(input = {}) {
  // Forge runtimes differ: older UI Kit passes { payload, context }, the
  // current runtime passes { call, context, contextToken } where the invoke
  // payload is nested under call. Accept both without losing fail-closed data.
  const payload = input.payload
    || (input.call && input.call.payload)
    || (input.call && typeof input.call === 'object' ? input.call : {})
    || {};
  const context = input.context || {};
  const action = payload.action;

  try {
    const actor = requireActor(context, payload.context);
    const pageId = pageIdFrom(payload, context);
    // FR-17: fail closed. The page-read check result is authoritative; a
    // non-numeric or unreadable page id is refused before any read or write.
    if (!(await canReadPage(pageId))) {
      return { status: 'refused', reason: 'You do not have access to this page.' };
    }
    const identity = { viewerKey: viewerKey(actor) };

    switch (action) {
      case 'getState': {
        const decisionId = ids(payload, context).decisionId;
        const record = await readSeal(pageId, decisionId);
        const draft = await kvs.get(draftKey(pageId));
        const sample = await kvs.get(`sample:v1:${pageId}`);
        // `draft` carries the recorded statement for the unsealed view.
        if (!record && !draft) return { view: 'empty', ...identity, sample: Boolean(sample) };
        if (!record) return { view: 'unsealed', draft, ...identity, sample: Boolean(sample) };
        return {
          view: 'sealed',
          decisionId: record.decisionId,
          statement: record.statement,
          sealedAt: record.sealedAt,
          version: record.version,
          evidenceCount: record.evidence.length,
          supersededBy: record.supersededBy || null,
          ...identity,
          sample: Boolean(sample),
        };
      }

      case 'recordDecision': {
        const statement = String(payload.statement || '').trim().slice(0, 500);
        if (!statement) return { status: 'refused', reason: 'A decision statement is required.' };
        const draft = {
          pageId,
          statement,
          ownerViewerKey: identity.viewerKey,
          createdAt: new Date().toISOString(),
          status: 'unsealed',
        };
        await kvs.set(draftKey(pageId), draft);
        return { status: 'recorded', draft };
      }

      case 'collectEvidence': {
        const result = await collectFromGraph({ pageId, cloudId: ids(payload, context).cloudId }, context);
        return result.ok
          ? { status: 'ready', evidence: result.evidence.map((item) => ({
              ari: item.ari, type: item.type, label: item.label, url: item.url, sealedState: item.sealedState,
            })), notes: result.notes }
          : { status: 'refused', reason: result.reason, notes: result.notes };
      }

      case 'seal':
        return sealDecision({ ...payload, pageId }, context);

      case 'check':
        return checkDecision({ ...payload, pageId }, context);

      case 'reconfirm':
        return reconfirmDecision({ ...payload, pageId }, context);

      case 'supersede':
        return supersedeDecision({ ...payload, pageId }, context);

      case 'simulate':
        return simulateChange({ ...payload, pageId }, context);

      case 'loadSample':
        return loadSample({ ...payload, pageId }, context);

      case 'removeSample':
        return removeSample({ ...payload, pageId }, context);

      case 'getSealRecord': {
        const record = await readSeal(pageId, ids(payload, context).decisionId);
        return record
          ? { status: 'ok', sealedAt: record.sealedAt, hashPrefix: String(record.hash).slice(0, 18), version: record.version, viewerKey: identity.viewerKey }
          : { status: 'none' };
      }

      default:
        return { status: 'refused', reason: `Unknown action: ${String(action)}` };
    }
  } catch (error) {
    if (error.code === 'NO_IDENTITY' || error.code === 'NOT_VISIBLE') {
      return { status: 'refused', reason: 'You do not have access to this decision.' };
    }
    return { status: 'error', reason: error.message };
  }
}
