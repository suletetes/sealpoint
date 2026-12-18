import api from '@forge/api';
import { emit } from './log';

const MAX_ATTEMPTS = 3;

export const QUERIES = {
  owners: `
    query sealpoint_confluencePageOwners($id: ID!, $after: String) {
      confluencePageOwners(id: $id, first: 25, after: $after) {
        edges { node { __typename ... on AtlassianUser { id accountId name } } }
        pageInfo { hasNextPage endCursor }
      }
    }`,

  linkedPages: `
    query sealpoint_confluencePageLinkedPages($id: ID!, $after: String) {
      confluencePageLinkedConfluencePages(id: $id, first: 25, after: $after) {
        edges { node { __typename ... on ConfluencePage {
          id pageId title status lastUpdatedAt webUrl
        } } }
        pageInfo { hasNextPage endCursor }
      }
    }`,

  assignedWork: `
    query sealpoint_assignedWork($userId: ID!, $after: String) {
      atlassianUserAssignedJiraWorkItems(userId: $userId, first: 25, after: $after) {
        edges { node { __typename ... on JiraWorkItem {
          id key issueId summary webUrl
          status { name statusId statusCategory { key name } }
        } } }
        pageInfo { hasNextPage endCursor }
      }
    }`,

  workItemGoals: `
    query sealpoint_workItemGoals($id: ID!, $after: String) {
      jiraWorkItemGoals(id: $id, first: 25, after: $after) {
        edges { node { __typename ... on AtlassianGoal {
          id key name archived updatedAt url goalType { state }
        } } }
        pageInfo { hasNextPage endCursor }
      }
    }`,

  workItemPullRequests: `
    query sealpoint_workItemPullRequests($id: ID!, $after: String) {
      jiraWorkItemLinkedExternalPullRequests(id: $id, first: 25, after: $after) {
        edges { node { __typename ... on ExternalPullRequest {
          id pullRequestId displayId title status url lastUpdatedAt
        } } }
        pageInfo { hasNextPage endCursor }
      }
    }`,

  goal: `
    query sealpoint_goal($id: ID!) {
      atlassianGoal(id: $id) {
        id key name archived updatedAt url goalType { state }
      }
    }`,

  goalUpdates: `
    query sealpoint_goalUpdates($goalId: ID!, $after: String) {
      atlassianGoalUpdates(goalId: $goalId, first: 25, after: $after) {
        edges { node { __typename ... on AtlassianGoalUpdate {
          id summary newState newScore missedUpdate createdAt url
        } } }
        pageInfo { hasNextPage endCursor }
      }
    }`,

  echo: `query { echo(myString: "Hello World!") }`,
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransient(error) {
  const text = JSON.stringify(error || '');
  return /RATE_LIMIT|TOO_MANY|TIMEOUT|UNAVAILABLE|throttl/i.test(text);
}

export function isGraphOk(json) {
  return Boolean(json && json.data && (!json.errors || json.errors.length === 0));
}

async function callGraph(query, variables) {
  const response = await api.asUser().requestTeamworkGraph(query, variables, null, null, {});
  if (typeof response.json === 'function') return response.json();
  if (response && response.data !== undefined) return { data: response.data, errors: response.errors || [] };
  return { data: null, errors: [{ message: 'Unexpected Teamwork Graph response' }] };
}

/** Returns {ok, data, reason}. Never converts a failed call into an empty success. */
export async function runGraphQuery(query, variables) {
  const started = Date.now();
  let last = { ok: false, queryOk: false, reason: 'Teamwork Graph query did not run', data: null };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const json = await callGraph(query, variables);
      if (isGraphOk(json)) {
        // FR-21: log outcome + duration, never variables or query text.
        emit({ event: 'twg.query', outcome: 'ok', attempt, durationMs: Date.now() - started });
        return { ok: true, queryOk: true, data: json.data, reason: null };
      }
      last = {
        ok: false,
        queryOk: false,
        data: json?.data || null,
        reason: json?.errors?.length ? JSON.stringify(json.errors) : 'Query returned no usable data',
        transient: isTransient(json?.errors),
      };
      if (!last.transient) break;
    } catch (error) {
      last = { ok: false, queryOk: false, data: null, reason: error.message, transient: isTransient(error) };
    }
    if (attempt < MAX_ATTEMPTS - 1) {
      await sleep(Math.min(1200, 200 * 2 ** attempt) + Math.floor(Math.random() * 250));
    }
  }
  emit({ event: 'twg.query', outcome: 'error', attempts: MAX_ATTEMPTS, durationMs: Date.now() - started });
  return last;
}

/** Follows hasNextPage, capped at 25 per query and a hard total of 25 objects. */
export async function collectConnection(query, variables, field) {
  const edges = [];
  let after = null;
  let pages = 0;
  do {
    const result = await runGraphQuery(query, { ...variables, after });
    if (!result.ok) return { ok: false, queryOk: false, edges, reason: result.reason };
    const connection = result.data?.[field] || {};
    const pageEdges = Array.isArray(connection.edges) ? connection.edges : [];
    for (const edge of pageEdges) {
      if (edge?.node) edges.push(edge.node);
      if (edges.length >= 25) break;
    }
    const info = connection.pageInfo || {};
    after = edges.length >= 25 ? null : (info.hasNextPage ? info.endCursor : null);
    pages += 1;
  } while (after && pages < 20 && edges.length < 25);
  return { ok: true, queryOk: true, edges, reason: null };
}
