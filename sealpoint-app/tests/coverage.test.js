const { pageAri, userAri, issueAri, goalAri, lastSegment } = require('../src/lib/ari');
const { loadSample, removeSample } = require('../src/sample');
const { listUnsupportedDecisions, verifyDecision } = require('../src/actions');
const { main } = require('../src/resolver');
const { collectConnection, QUERIES } = require('../src/lib/twg');
const { readSeal, deleteSeal } = require('../src/lib/kvs');
const apiMock = require('@forge/api').default;
const kvsMock = require('@forge/kvs');

const context = {
  principal: { accountId: 'acc-1' },
  cloudId: 'cloud-1',
  extension: { content: { id: '1001' }, space: { id: '55', key: 'PAY' } },
};

const response = (data, errors = []) => ({ status: 200, json: async () => ({ data, errors }) });

function installRest() {
  apiMock.asUser().requestConfluence.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return { status: 201, json: async () => ({ id: '3001' }) };
    if (options?.method === 'DELETE') return { status: 204, json: async () => ({}) };
    if (options?.method === 'PUT') return { status: 200, json: async () => ({}) };
    return {
      status: 200,
      json: async () => ({
        id: '1001', status: 'current', title: 'Decision page', ownerId: 'acc-1',
        version: { number: 7 }, body: { storage: { value: '<p>x</p>' } },
      }),
    };
  });
  apiMock.asUser().requestJira.mockImplementation(async (url, options) => {
    if (options?.method === 'POST') return { status: 201, json: async () => ({ id: '10001', key: 'ORB-41' }) };
    if (options?.method === 'DELETE') return { status: 204, json: async () => ({}) };
    if (options?.method === 'PUT') return { status: 204, json: async () => ({}) };
    return {
      status: 200,
      json: async () => ({ fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, summary: 'x', description: {} } }),
    };
  });
}

beforeEach(() => {
  kvsMock.__reset();
  apiMock.authorize.mockImplementation(() => ({
    onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => true) })),
  }));
  installRest();
  apiMock.asUser().requestTeamworkGraph.mockResolvedValue(response({ echo: 'Hello World!' }));
});

describe('ARI helpers', () => {
  test('build all documented ARI formats', () => {
    expect(pageAri('123', 'cloud-1')).toBe('ari:cloud:confluence:cloud-1:page/123');
    expect(userAri('acc-1')).toBe('ari:cloud:identity::user/acc-1');
    expect(issueAri('10001', 'cloud-1')).toBe('ari:cloud:jira:cloud-1:issue/10001');
    expect(goalAri('789', 'cloud-1')).toBe('ari:cloud:townsquare:cloud-1:goal/789');
    expect(lastSegment(goalAri('789', 'cloud-1'))).toBe('789');
    expect(lastSegment(null)).toBe('');
  });
});

describe('sample lifecycle', () => {
  test('refuses without a space id', async () => {
    const result = await loadSample({ spaceId: '' }, { ...context, extension: { content: { id: '1001' } } });
    expect(result.status).toBe('refused');
  });

  test('creates pages and issues, then is idempotent', async () => {
    const first = await loadSample({}, context);
    expect(first.status).toBe('created');
    expect(first.graphReady).toBe(false);
    const second = await loadSample({}, context);
    expect(second.idempotent).toBe(true);
  });

  test('removes sample data and reports counts', async () => {
    await loadSample({}, context);
    const result = await removeSample({}, context);
    expect(result.status).toBe('clean');
    expect(result.removed.pages).toBe(2);
    expect(result.removed.issues).toBe(2);
  });

  test('cleanup with no sample is a no-op', async () => {
    const result = await removeSample({}, context);
    expect(result.removed.pages).toBe(0);
  });
});

describe('resolver edge actions', () => {
  test('unknown action is refused, not silently ignored', async () => {
    const result = await main({ payload: { action: 'does-not-exist' }, context });
    expect(result.status).toBe('refused');
  });

  test('getSealRecord reports none before sealing', async () => {
    const result = await main({ payload: { action: 'getSealRecord' }, context });
    expect(result.status).toBe('none');
  });

  test('non-identity errors are returned as errors without leaking data', async () => {
    apiMock.asUser().requestTeamworkGraph.mockRejectedValueOnce(new Error('graph exploded'));
    const result = await main({ payload: { action: 'collectEvidence' }, context });
    expect(result.status).toBe('refused');
  });

  test('supersede refuses an empty successor', async () => {
    const result = await main({ payload: { action: 'supersede', supersededBy: '' }, context });
    expect(result.status).toBe('refused');
  });
});

describe('enumeration and filters', () => {
  test('partial decisions are counted but not reported as unsupported', async () => {
    const { kvs } = kvsMock;
    await kvs.set('seal:v1:viewer:' + require('../src/lib/identity').viewerKey('acc-1') + '::decision-1001', {
      decisionId: 'decision-1001', pageId: '1001', state: 'sealed', sealedAt: '2026-11-27',
    });
    await kvs.setSecret('seal:v1:page:1001:decision-1001', {
      decisionId: 'decision-1001', pageId: '1001', statement: 'PAY retire pricing',
      sealedAt: '2026-11-27', version: 1, supersededBy: null,
      evidence: [{ ari: 'ari:cloud:jira:cloud-1:issue/1', type: 'jira-work-item', label: 'ORB-1', sealedState: { status: 'Done' }, check: { queryKey: 'assignedWork', variables: {}, field: 'atlassianUserAssignedJiraWorkItems', id: 'x' } }],
    });
    apiMock.asUser().requestTeamworkGraph.mockResolvedValue(response({ atlassianUserAssignedJiraWorkItems: { edges: [], pageInfo: { hasNextPage: false } } }));
    const result = await listUnsupportedDecisions({}, context);
    expect(result.decisions).toHaveLength(0);
    expect(result.summary).toContain('could not be fully checked');
  });

  test('projectKey filter narrows results', async () => {
    const result = await listUnsupportedDecisions({ projectKey: 'ZZZ' }, context);
    expect(result.decisions).toHaveLength(0);
  });

  test('verifyDecision with no seal returns an empty summary', async () => {
    const result = await verifyDecision({}, context);
    expect(result.decisions).toHaveLength(0);
  });

  test('pagination follows cursors in memory', async () => {
    apiMock.asUser().requestTeamworkGraph.mockImplementation(async (query, variables) => {
      if (variables?.after) {
        return response(connection('confluencePageOwners', [{ id: 'ari:cloud:identity::user/acc-2', accountId: 'acc-2', name: 'B' }]));
      }
      return response({
        confluencePageOwners: {
          edges: [{ node: { id: 'ari:cloud:identity::user/acc-1', accountId: 'acc-1', name: 'A' } }],
          pageInfo: { hasNextPage: true, endCursor: 'cursor-1' },
        },
      });
    });
    const result = await collectConnection(QUERIES.owners, { id: 'page-ari' }, 'confluencePageOwners');
    expect(result.ok).toBe(true);
    expect(result.edges).toHaveLength(2);
  });

  test('deleted seals can be read as undefined', async () => {
    await deleteSeal('1001', 'decision-1001', require('../src/lib/identity').viewerKey('acc-1'));
    expect(await readSeal('1001', 'decision-1001')).toBeUndefined();
  });
});

function connection(field, nodes) {
  return { [field]: { edges: nodes.map((node) => ({ node })), pageInfo: { hasNextPage: false, endCursor: null } } };
}
