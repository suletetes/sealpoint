const { runGraphQuery, collectConnection, QUERIES } = require('../src/lib/twg');
const { getActor, viewerKey } = require('../src/lib/identity');
const { canReadPage } = require('../src/lib/access');
const { simulateChange } = require('../src/demo');
const { listUnsupportedDecisions, verifyDecision, getDecision } = require('../src/actions');
const { main } = require('../src/resolver');
const apiMock = require('@forge/api').default;
const kvsMock = require('@forge/kvs');

const context = {
  principal: { accountId: 'acc-1' },
  cloudId: 'cloud-1',
  extension: { content: { id: '1001' }, space: { id: '55', key: 'PAY' } },
};

const response = (data, errors = []) => ({ status: 200, json: async () => ({ data, errors }) });

beforeEach(() => {
  kvsMock.__reset();
  apiMock.authorize.mockImplementation(() => ({
    onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => true) })),
  }));
  apiMock.asUser().requestTeamworkGraph.mockResolvedValue(response({ echo: 'Hello World!' }));
  apiMock.asUser().requestConfluence.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return { status: 201, json: async () => ({ id: '3001' }) };
    if (options?.method === 'PUT') return { status: 200, json: async () => ({}) };
    return {
      status: 200,
      json: async () => ({
        id: '2001',
        status: 'current',
        title: 'Pricing migration runbook',
        ownerId: 'acc-1',
        version: { number: 7 },
        body: { storage: { value: '<p>runbook</p>' } },
      }),
    };
  });
  apiMock.asUser().requestJira.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return { status: 204, json: async () => ({}) };
    if (String(url).includes('/transitions')) {
      return { status: 200, json: async () => ({ transitions: [{ id: '31', name: 'To Do' }] }) };
    }
    return {
      status: 200,
      json: async () => ({ fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, summary: 'x', description: {} } }),
    };
  });
});

describe('identity and authorisation', () => {
  test('uses principal.accountId before payload context', () => {
    expect(getActor({ principal: { accountId: 'a' } }, { accountId: 'b' })).toBe('a');
  });

  test('accepts resolver accountId but never a client payload accountId', () => {
    expect(getActor({ accountId: 'r' })).toBe('r');
    expect(getActor({}, { accountId: 'p' })).toBeNull();
    expect(getActor({}, {})).toBeNull();
  });

  test('viewerKey is stable and non-reversible', () => {
    const key = viewerKey('acc-1');
    expect(key).toHaveLength(32);
    expect(key).not.toContain('acc-1');
    expect(viewerKey('acc-1')).toBe(key);
  });

  test('non-numeric page ids are never readable', async () => {
    expect(await canReadPage('abc;DROP')).toBe(false);
  });

  test('authorize errors fail closed', async () => {
    apiMock.authorize.mockImplementation(() => { throw new Error('permission service down'); });
    expect(await canReadPage('1001')).toBe(false);
  });
});

describe('TWG failure semantics', () => {
  test('HTTP 200 with errors[] is not ok', async () => {
    apiMock.asUser().requestTeamworkGraph.mockResolvedValue(response({}, [{ message: 'DataFetchingException' }]));
    const result = await runGraphQuery(QUERIES.echo, {});
    expect(result.ok).toBe(false);
    expect(result.reason).toContain('DataFetchingException');
  });

  test('empty data with no errors is ok (assembly decides refusal)', async () => {
    apiMock.asUser().requestTeamworkGraph.mockResolvedValue(response({ confluencePageOwners: { edges: [], pageInfo: { hasNextPage: false } } }));
    const result = await collectConnection(QUERIES.owners, { id: 'x' }, 'confluencePageOwners');
    expect(result.ok).toBe(true);
    expect(result.edges).toHaveLength(0);
  });

  test('rate limit retries then succeeds', async () => {
    let calls = 0;
    apiMock.asUser().requestTeamworkGraph.mockImplementation(async () => {
      calls += 1;
      if (calls === 1) return response({}, [{ message: 'RATE_LIMIT_EXCEEDED' }]);
      return response({ echo: 'ok' });
    });
    const result = await runGraphQuery(QUERIES.echo, {});
    expect(result.ok).toBe(true);
    expect(calls).toBe(2);
  });

  test('persistent rate limit stops after 3 attempts', async () => {
    let calls = 0;
    apiMock.asUser().requestTeamworkGraph.mockImplementation(async () => {
      calls += 1;
      return response({}, [{ message: 'RATE_LIMIT_EXCEEDED' }]);
    });
    const result = await runGraphQuery(QUERIES.echo, {});
    expect(result.ok).toBe(false);
    expect(calls).toBe(3);
  });
});

function connection(field, nodes) {
  return { [field]: { edges: nodes.map((node) => ({ node })), pageInfo: { hasNextPage: false, endCursor: null } } };
}

function installFullGraph() {
  apiMock.asUser().requestTeamworkGraph.mockImplementation(async (query) => {
    if (query.includes('confluencePageOwners')) {
      return response(connection('confluencePageOwners', [
        { id: 'ari:cloud:identity::user/acc-1', accountId: 'acc-1', name: 'Mara' },
      ]));
    }
    if (query.includes('confluencePageLinkedConfluencePages')) {
      return response(connection('confluencePageLinkedConfluencePages', [
        { id: 'ari:cloud:confluence:cloud-1:page/2001', pageId: '2001', title: 'Runbook', status: 'current', lastUpdatedAt: '2026-11-01', webUrl: 'https://example.atlassian.net/wiki/x' },
      ]));
    }
    if (query.includes('atlassianUserAssignedJiraWorkItems')) {
      return response(connection('atlassianUserAssignedJiraWorkItems', [
        { id: 'ari:cloud:jira:cloud-1:issue/10001', issueId: '10001', key: 'ORB-41', summary: 'Checkout', webUrl: 'https://example.atlassian.net/browse/ORB-41', status: { name: 'Done', statusCategory: { key: 'done' } } },
      ]));
    }
    if (query.includes('jiraWorkItemGoals')) {
      return response(connection('jiraWorkItemGoals', []));
    }
    if (query.includes('jiraWorkItemLinkedExternalPullRequests')) {
      return response(connection('jiraWorkItemLinkedExternalPullRequests', []));
    }
    return response({ echo: 'Hello World!' });
  });
}

describe('action DTO boundary', () => {
  beforeEach(() => installFullGraph());

  test('listUnsupportedDecisions returns no ARI, URL or hash', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const result = await listUnsupportedDecisions({}, context);
    expect(Array.isArray(result.decisions)).toBe(true);
    const text = JSON.stringify(result);
    expect(text).not.toContain('ari:cloud:');
    expect(text).not.toContain('hmac-sha256:');
    expect(text).not.toContain('https://example.atlassian.net');
  });

  test('verifyDecision with a wrong typed pageId is gated by context', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const result = await verifyDecision({ pageId: '9999' }, context);
    expect(result.decisions).toHaveLength(1);
  });

  test('getDecision reports sealed items without graph identifiers', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const result = await getDecision({}, context);
    expect(result.decisions).toHaveLength(1);
    const text = JSON.stringify(result.decisions[0].sealedItems);
    expect(text).not.toContain('ari:cloud:');
  });
});

describe('demo helper', () => {
  test('refuses on a page without sample data', async () => {
    const result = await simulateChange({ pageId: '1001' }, context);
    expect(result.status).toBe('refused');
  });

  test('mutates real sample data and reports each action', async () => {
    await main({ payload: { action: 'loadSample' }, context });
    apiMock.asUser().requestJira.mockImplementation(async (url, options) => {
      if (options?.method === 'POST') return { status: 204, json: async () => ({}) };
      if (String(url).includes('/transitions')) {
        return { status: 200, json: async () => ({ transitions: [{ id: '31', name: 'To Do' }] }) };
      }
      return { status: 200, json: async () => ({ fields: { status: { name: 'Done' } } }) };
    });
    const result = await simulateChange({ pageId: '1001' }, context);
    expect(result.status).toBe('changed');
    expect(result.actions).toHaveLength(2);
    expect(result.actions.every((action) => action.ok)).toBe(true);
  });
});
