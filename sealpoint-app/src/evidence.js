import api from '@forge/api';
import { QUERIES, collectConnection, runGraphQuery } from './lib/twg';
import { pageAri, userAri } from './lib/ari';
import { getConfluencePage, getJiraIssue } from './lib/rest';
import { requireActor } from './lib/identity';
import { canReadPage } from './lib/access';

const MAX_WORK_ITEMS = 5;

// NFR-01: cache ONLY evidence assembly, 30s, keyed pageId + decisionId +
// cloudId, invalidated on seal / re-confirmation. Check results are never
// cached. In-memory per function instance; correctness preserved (check
// re-reads live state; assembly may reuse a fresh cached set).
const EVIDENCE_CACHE = new Map();
const EVIDENCE_TTL_MS = 30000;

function evidenceCacheKey(pageId, cloudId, decisionId) {
  return `${pageId}|${cloudId}|${decisionId || ''}`;
}

export function invalidateEvidence(pageId, decisionId) {
  for (const key of Array.from(EVIDENCE_CACHE.keys())) {
    if (key.startsWith(`${pageId}|`) && (decisionId === undefined || key.endsWith(`|${decisionId}`))) {
      EVIDENCE_CACHE.delete(key);
    }
  }
}

export function clearEvidenceCache() {
  EVIDENCE_CACHE.clear();
}

function uniqueBy(items, keyFn) {
  const seen = new Set();
  return items.filter((item) => {
    const key = keyFn(item);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function pageEvidence(node, variables) {
  return {
    ari: node.id,
    type: 'confluence-page',
    label: node.title || node.pageId || 'Confluence page',
    url: node.webUrl || null,
    sealedState: {
      title: node.title || null,
      status: node.status || null,
      lastUpdatedAt: node.lastUpdatedAt || null,
    },
    check: {
      queryKey: 'linkedPages',
      variables,
      field: 'confluencePageLinkedConfluencePages',
      id: node.id,
      rest: { kind: 'confluence', id: node.pageId },
    },
  };
}

function workItemEvidence(node, variables) {
  return {
    ari: node.id,
    type: 'jira-work-item',
    label: node.key || node.summary || 'Jira work item',
    url: node.webUrl || null,
    sealedState: {
      summary: node.summary || null,
      status: node.status?.name || null,
      statusCategory: node.status?.statusCategory?.key || null,
    },
    check: {
      queryKey: 'assignedWork',
      variables,
      field: 'atlassianUserAssignedJiraWorkItems',
      id: node.id,
      rest: { kind: 'jira', id: node.issueId || node.key },
    },
  };
}

function goalEvidence(node, variables) {
  return {
    ari: node.id,
    type: 'atlassian-goal',
    label: node.name || node.key || 'Goal',
    url: node.url || null,
    sealedState: {
      name: node.name || null,
      archived: Boolean(node.archived),
      state: node.goalType?.state || null,
      updatedAt: node.updatedAt || null,
    },
    check: {
      queryKey: 'workItemGoals',
      variables,
      field: 'jiraWorkItemGoals',
      id: node.id,
    },
  };
}

function pullRequestEvidence(node, variables) {
  return {
    ari: node.id,
    type: 'external-pull-request',
    label: node.title || node.displayId || 'Pull request',
    url: node.url || null,
    sealedState: {
      title: node.title || null,
      status: node.status || null,
      lastUpdatedAt: node.lastUpdatedAt || null,
    },
    check: {
      queryKey: 'workItemPullRequests',
      variables,
      field: 'jiraWorkItemLinkedExternalPullRequests',
      id: node.id,
    },
  };
}

function ownerEvidence(node, variables) {
  return {
    ari: node.id,
    type: 'atlassian-user',
    label: node.name || node.accountId || 'Owner',
    url: null,
    sealedState: { name: node.name || null, accountId: node.accountId || null },
    check: {
      queryKey: 'owners',
      variables,
      field: 'confluencePageOwners',
      id: node.id,
    },
  };
}

/**
 * Builds the evidence set exclusively from Teamwork Graph curated queries.
 * No evidence object is accepted from free text. If any required hop fails,
 * the caller refuses to seal rather than assembling a partial set.
 */
export async function collectFromGraph(payload = {}, context = {}) {
  requireActor(context, payload.context);
  const pageId = String(payload.pageId || context.extension?.content?.id || '').trim();
  const cloudId = String(payload.cloudId || context.cloudId || '').trim();
  if (!/^\d+$/.test(pageId) || !cloudId) {
    return { ok: false, reason: 'A numeric page id and cloudId are required', evidence: [] };
  }
  // FR-17: this function is also a standalone Forge handler; never assemble
  // evidence for a page the current user cannot read. Fail closed as a
  // refusal (T1.4 ok:false), not a thrown error.
  if (!(await canReadPage(pageId))) {
    return { ok: false, evidence: [], reason: 'The current user cannot read this page' };
  }

  // NFR-01: reuse a fresh cached assembly if present.
  const cacheKey = evidenceCacheKey(pageId, cloudId, payload.decisionId);
  const cached = EVIDENCE_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.at <= EVIDENCE_TTL_MS) {
    return { ...cached.result, cached: true };
  }

  const pageIdentifier = pageAri(pageId, cloudId);
  const notes = [];
  const ownersResult = await collectConnection(QUERIES.owners, { id: pageIdentifier }, 'confluencePageOwners');
  const pagesResult = await collectConnection(QUERIES.linkedPages, { id: pageIdentifier }, 'confluencePageLinkedConfluencePages');

  if (!ownersResult.ok) {
    return {
      ok: false,
      evidence: [],
      reason: 'Evidence could not be assembled from Teamwork Graph',
      notes: [ownersResult.reason].filter(Boolean),
    };
  }
  // A stale linked-page edge can make TWG return a GraphQL null-node error.
  // Keep owners authoritative and record a partial-note instead of refusing
  // the whole assembly; never invent the missing pages.
  if (!pagesResult.ok) notes.push(`Linked pages unavailable: ${pagesResult.reason}`);

  const owners = uniqueBy(ownersResult.edges, (node) => node.id).slice(0, 25);
  const linkedPages = pagesResult.ok ? uniqueBy(pagesResult.edges, (node) => node.id).slice(0, 25) : [];
  const evidence = [
    ...owners.map((node) => ownerEvidence(node, { id: pageIdentifier })),
    ...linkedPages.map((node) => pageEvidence(node, { id: pageIdentifier })),
  ];
  const workItems = [];

  for (const owner of owners) {
    const variables = { userId: userAri(owner.accountId || owner.id) };
    const result = await collectConnection(QUERIES.assignedWork, variables, 'atlassianUserAssignedJiraWorkItems');
    if (!result.ok) {
      notes.push(`Assigned work unavailable for ${owner.name || owner.id}: ${result.reason}`);
      continue;
    }
    for (const node of uniqueBy(result.edges, (item) => item.id)) {
      if (!workItems.some((item) => item.ari === node.id)) {
        workItems.push({ node, variables });
      }
    }
  }

  const selected = workItems.slice(0, MAX_WORK_ITEMS);
  for (const { node, variables } of selected) {
    evidence.push(workItemEvidence(node, variables));
    const goals = await collectConnection(QUERIES.workItemGoals, { id: node.id }, 'jiraWorkItemGoals');
    const prs = await collectConnection(QUERIES.workItemPullRequests, { id: node.id }, 'jiraWorkItemLinkedExternalPullRequests');
    if (goals.ok) {
      for (const goal of uniqueBy(goals.edges, (item) => item.id)) {
        evidence.push(goalEvidence(goal, { id: node.id }));
      }
    } else {
      notes.push(`Goals unavailable for ${node.id}: ${goals.reason}`);
    }
    if (prs.ok) {
      for (const pr of uniqueBy(prs.edges, (item) => item.id)) {
        evidence.push(pullRequestEvidence(pr, { id: node.id }));
      }
    } else {
      notes.push(`Pull requests unavailable for ${node.id}: ${prs.reason}`);
    }
  }

  const deduped = uniqueBy(evidence, (item) => item.ari);
  if (deduped.length === 0) {
    return {
      ok: false,
      evidence: [],
      reason: 'No graph-linked evidence was found for this page',
      notes,
    };
  }
  // FR-04: a decision seals 1-25 objects. An oversized union refuses; it is
  // never silently truncated.
  if (deduped.length > 25) {
    return {
      ok: false,
      evidence: [],
      reason: `Evidence union exceeds the 25-object limit (${deduped.length} objects); refusing to seal. Narrow the linked evidence.`,
      notes,
    };
  }

  // Enrich REST-recheckable objects with a keyed content fingerprint.
  for (const item of deduped) {
    if (item.check?.rest?.kind === 'confluence') {
      const observed = await getConfluencePage(api, item.check.rest.id);
      if (observed.status === 'ok') item.sealedState.restVersion = observed.state.version;
      else notes.push(`Confluence fingerprint unavailable for ${item.ari}: ${observed.reason}`);
    }
    if (item.check?.rest?.kind === 'jira') {
      const observed = await getJiraIssue(api, item.check.rest.id);
      if (observed.status === 'ok') {
        item.sealedState.restStatus = observed.state.status;
        item.sealedState.restDescription = observed.state.description;
      } else {
        notes.push(`Jira fingerprint unavailable for ${item.ari}: ${observed.reason}`);
      }
    }
  }

  const result = { ok: true, evidence: deduped, notes, reason: null };
  EVIDENCE_CACHE.set(cacheKey, { at: Date.now(), result });
  return result;
}

/** Bounded concurrency (≤5). T3.1 `Promise.allSettled`; `unknown` never rejects. */
async function mapLimit(items, limit, worker) {
  const results = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      try {
        results[index] = await worker(items[index], index);
      } catch (error) {
        // Any unexpected rejection becomes `unknown`, never a whole-check
        // failure and never `unchanged`.
        const ari = items[index] && items[index].ari;
        results[index] = { ari, status: 'unknown', reason: error.message || 'check failed' };
      }
    }
  }
  const size = Math.max(1, Math.min(limit, items.length || 1));
  // T3.1: allSettled; independent checks don't reject the batch.
  await Promise.allSettled(Array.from({ length: size }, () => run()));
  return results.filter((row) => row != null);
}

function withTimeout(ms, promise, onTimeout) {
  let timer;
  return Promise.race([
    promise,
    new Promise((resolve) => { timer = setTimeout(() => resolve(onTimeout()), ms); }),
  ]).finally(() => clearTimeout(timer));
}

const OBSERVE_TIMEOUT_MS = 15000; // T3.1 hard deadline ~15s; UI resolver ≤25s

async function observeOne(item) {
  // T3.1: per-object hard deadline; a slow object is `unknown`, not safe.
  return withTimeout(
    OBSERVE_TIMEOUT_MS,
    observeOneInner(item),
    () => ({ ari: item && item.ari, status: 'unknown', reason: 'Object check timed out' }),
  );
}

async function observeOneInner(item) {
  const check = item.check;
  if (!check || !QUERIES[check.queryKey]) {
    return { ari: item.ari, status: 'unknown', reason: 'No check descriptor was sealed' };
  }
  const result = await runGraphQuery(QUERIES[check.queryKey], check.variables);
  if (!result.ok) {
    return { ari: item.ari, status: 'unknown', reason: result.reason };
  }
  const connection = result.data?.[check.field] || {};
  const node = (connection.edges || [])
    .map((edge) => edge?.node)
    .find((candidate) => candidate && candidate.id === check.id);
  if (!node) {
    // An empty graph result can mean a missing scope; never call it a change.
    return { ari: item.ari, status: 'unknown', reason: 'Object was not returned by the re-query' };
  }
  const state = { ...item.sealedState };
  if (node.status?.name !== undefined) state.status = node.status.name;
  if (node.status?.statusCategory?.key !== undefined) state.statusCategory = node.status.statusCategory.key;
  if (node.summary !== undefined) state.summary = node.summary;
  if (node.title !== undefined) state.title = node.title;
  if (node.status !== undefined && typeof node.status === 'string') state.status = node.status;
  if (node.lastUpdatedAt !== undefined) state.lastUpdatedAt = node.lastUpdatedAt;
  if (node.archived !== undefined) state.archived = Boolean(node.archived);
  if (node.goalType?.state !== undefined) state.state = node.goalType.state;
  if (node.updatedAt !== undefined) state.updatedAt = node.updatedAt;
  if (node.name !== undefined && item.type === 'atlassian-user') state.name = node.name;

  let restFailure = null;
  if (item.check?.rest?.kind === 'confluence') {
    const observed = await getConfluencePage(api, item.check.rest.id);
    if (observed.status === 'ok') state.restVersion = observed.state.version;
    else restFailure = observed.reason;
  }
  if (item.check?.rest?.kind === 'jira') {
    const observed = await getJiraIssue(api, item.check.rest.id);
    if (observed.status === 'ok') {
      state.restStatus = observed.state.status;
      state.restDescription = observed.state.description;
    } else {
      restFailure = observed.reason;
    }
  }

  return restFailure
    ? { ari: item.ari, status: 'unknown', reason: restFailure }
    : { ari: item.ari, status: 'ok', state, errors: [] };
}

/** Re-issues the identical queries as the same user to observe current state. */
export async function observeEvidence(sealedEvidence) {
  return mapLimit(sealedEvidence || [], 5, observeOne);
}
