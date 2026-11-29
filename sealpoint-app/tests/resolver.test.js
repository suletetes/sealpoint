const { main } = require('../src/resolver');
const kvsMock = require('@forge/kvs');
const apiMock = require('@forge/api').default;

const context = {
  principal: { accountId: 'acc-1' },
  cloudId: 'cloud-1',
  extension: { content: { id: '1001' }, space: { id: '55', key: 'PAY' } },
};

function connection(field, nodes) {
  return {
    [field]: {
      edges: nodes.map((node) => ({ node })),
      pageInfo: { hasNextPage: false, endCursor: null },
    },
  };
}

function graphResponse(data, errors = []) {
  return { status: 200, json: async () => ({ data, errors }) };
}

function installGraph() {
  apiMock.asUser().requestTeamworkGraph.mockImplementation(async (query) => {
    if (query.includes('confluencePageOwners')) {
      return graphResponse(connection('confluencePageOwners', [
        { id: 'ari:cloud:identity::user/acc-1', accountId: 'acc-1', name: 'Mara' },
      ]));
    }
    if (query.includes('confluencePageLinkedConfluencePages')) {
      return graphResponse(connection('confluencePageLinkedConfluencePages', [
        {
          id: 'ari:cloud:confluence:cloud-1:page/2001',
          pageId: '2001',
          title: 'Pricing migration runbook',
          status: 'current',
          lastUpdatedAt: '2026-11-01T00:00:00Z',
          webUrl: 'https://example.atlassian.net/wiki/spaces/PAY/pages/2001',
        },
      ]));
    }
    if (query.includes('atlassianUserAssignedJiraWorkItems')) {
      return graphResponse(connection('atlassianUserAssignedJiraWorkItems', [
        {
          id: 'ari:cloud:jira:cloud-1:issue/10001',
          issueId: '10001',
          key: 'ORB-41',
          summary: 'Checkout fails on legacy pricing fallback',
          webUrl: 'https://example.atlassian.net/browse/ORB-41',
          status: { name: 'Done', statusCategory: { key: 'done' } },
        },
      ]));
    }
    if (query.includes('jiraWorkItemGoals')) {
      return graphResponse(connection('jiraWorkItemGoals', [
        { id: 'ari:cloud:townsquare:cloud-1:goal/789', key: 'Q4', name: 'Checkout reliability Q4', archived: false, updatedAt: '2026-11-01', url: 'https://example/goal/789', goalType: { state: 'ON_TRACK' } },
      ]));
    }
    if (query.includes('jiraWorkItemLinkedExternalPullRequests')) {
      return graphResponse(connection('jiraWorkItemLinkedExternalPullRequests', []));
    }
    return graphResponse({});
  });

  apiMock.asUser().requestConfluence.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return { status: 200, json: async () => ({ id: '3001' }) };
    return {
      status: 200,
      json: async () => ({
        id: '1001',
        status: 'current',
        title: 'Decision: retire the legacy pricing service',
        ownerId: 'acc-1',
        version: { number: 7 },
        body: { storage: { value: '<p>decision</p>' } },
      }),
    };
  });

  apiMock.asUser().requestJira.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return { status: 204, json: async () => ({}) };
    return {
      status: 200,
      json: async () => ({
        fields: {
          status: { name: 'Done', statusCategory: { key: 'done' } },
          summary: 'Checkout fails',
          description: { type: 'doc', version: 1, content: [] },
        },
      }),
    };
  });
}

beforeEach(() => {
  kvsMock.__reset();
  installGraph();
});

test('getState is empty before a decision is recorded', async () => {
  const result = await main({ payload: { action: 'getState' }, context });
  expect(result.view).toBe('empty');
  expect(result.viewerKey).toHaveLength(32);
});

test('recordDecision stores a draft and rejects an empty statement', async () => {
  const refused = await main({ payload: { action: 'recordDecision', statement: '   ' }, context });
  expect(refused.status).toBe('refused');
  const recorded = await main({ payload: { action: 'recordDecision', statement: 'Retire the legacy pricing service.' }, context });
  expect(recorded.status).toBe('recorded');
  const state = await main({ payload: { action: 'getState' }, context });
  expect(state.view).toBe('unsealed');
});

test('sealDecision refuses when no graph evidence can be assembled', async () => {
  apiMock.asUser().requestTeamworkGraph.mockResolvedValue(graphResponse({}, []));
  const result = await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  expect(result.status).toBe('refused');
  expect(result.sealCreated).toBe(false);
});

test('full seal -> check flow produces a supported result', async () => {
  const sealed = await main({ payload: { action: 'seal', statement: 'Retire the legacy pricing service.' }, context });
  expect(sealed.status).toBe('sealed');
  expect(sealed.evidence.length).toBeGreaterThanOrEqual(3);
  expect(sealed.hash).toMatch(/^hmac-sha256:/);

  const checked = await main({ payload: { action: 'check' }, context });
  expect(checked.status).toBe('supported');
  expect(checked.unknownCount).toBe(0);
});

test('re-sealing unchanged state is idempotent', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  const first = await main({ payload: { action: 'getState' }, context });
  const second = await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  expect(second.idempotent).toBe(true);
  const after = await main({ payload: { action: 'getState' }, context });
  expect(after.sealedAt).toBe(first.sealedAt);
});

test('a graph error at check time becomes unknown, never unchanged', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  apiMock.asUser().requestTeamworkGraph.mockImplementation(async () => graphResponse({ data: null }, [{ message: 'DataFetchingException' }]));
  const checked = await main({ payload: { action: 'check' }, context });
  expect(checked.status).toBe('partial');
  expect(checked.changedCount).toBe(0);
  expect(checked.unknownCount).toBeGreaterThan(0);
});

test('a superseded decision is historical and excluded from unsupported lists', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  const superseded = await main({ payload: { action: 'supersede', supersededBy: 'decision-1002' }, context });
  expect(superseded.status).toBe('superseded');
  const state = await main({ payload: { action: 'getState' }, context });
  expect(state.supersededBy).toBe('decision-1002');
  const { listUnsupportedDecisions } = require('../src/actions');
  const list = await listUnsupportedDecisions({}, context);
  expect(list.decisions).toHaveLength(0);
  const refused = await main({ payload: { action: 'reconfirm' }, context });
  expect(refused.status).toBe('refused');
});

test('cross-user seal read is denied', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  const other = { ...context, principal: { accountId: 'acc-2' }, extension: { content: { id: '1002' } } };
  const result = await main({ payload: { action: 'getState' }, context: other });
  expect(result.view).toBe('empty');
});

test('missing identity fails closed', async () => {
  const result = await main({ payload: { action: 'getState' }, context: { cloudId: 'cloud-1', extension: context.extension } });
  expect(result.status).toBe('refused');
});

test('typed pageId cannot override context for authorisation', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  const result = await main({
    payload: { action: 'getState', pageId: '9999' },
    context,
  });
  expect(result.view).toBe('sealed');
});
