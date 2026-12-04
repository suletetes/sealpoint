// rovo:mcp minimal DTO boundary (task T6.5 + FR-16). 
const { mcpGetDecision, mcpVerifyDecision, mcpListUnsupportedDecisions } = require('../src/mcp');
const { main } = require('../src/resolver');
const apiMock = require('@forge/api').default;
const kvsMock = require('@forge/kvs');

const context = { principal: { accountId: 'acc-1' }, cloudId: 'cloud-1', extension: { content: { id: '1001' }, space: { id: '55', key: 'PAY' } } };
const response = (data, errors = []) => ({ status: 200, json: async () => ({ data, errors }) });
function connection(field, nodes) { return { [field]: { edges: nodes.map((n) => ({ node: n })), pageInfo: { hasNextPage: false, endCursor: null } } }; }

beforeEach(() => {
  kvsMock.__reset();
  apiMock.authorize.mockImplementation(() => ({ onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => true) })) }));
  apiMock.asUser().requestConfluence.mockImplementation(async () => ({ status: 200, json: async () => ({ id: '1001', status: 'current', title: 'T', ownerId: 'acc-1', version: { number: 7 }, body: { storage: { value: '<p>x</p>' } } }) }));
  apiMock.asUser().requestJira.mockImplementation(async () => ({ status: 200, json: async () => ({ fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, summary: 's', description: null } }) }));
  apiMock.asUser().requestTeamworkGraph.mockImplementation(async (query) => {
    if (query.includes('confluencePageOwners')) return response(connection('confluencePageOwners', [{ id: 'ari:cloud:identity::user/acc-1', accountId: 'acc-1', name: 'Mara' }]));
    if (query.includes('confluencePageLinkedConfluencePages')) return response(connection('confluencePageLinkedConfluencePages', [{ id: 'ari:cloud:confluence:cloud-1:page/2001', pageId: '2001', title: 'R', status: 'current', lastUpdatedAt: 'x', webUrl: 'https://x' }]));
    if (query.includes('atlassianUserAssignedJiraWorkItems')) return response(connection('atlassianUserAssignedJiraWorkItems', []));
    if (query.includes('jiraWorkItemGoals')) return response(connection('jiraWorkItemGoals', []));
    if (query.includes('jiraWorkItemLinkedExternalPullRequests')) return response(connection('jiraWorkItemLinkedExternalPullRequests', []));
    return response({});
  });
});

test('rovo:mcp `mcp-*` tools return only {decisionId,status,pageId}; no graph/PII/hash', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  const get = await mcpGetDecision({}, context);
  const verify = await mcpVerifyDecision({}, context);
  const list = await mcpListUnsupportedDecisions({}, context);
  for (const out of [get, verify, list]) {
    const text = JSON.stringify(out);
    expect(text).not.toContain('ari:cloud:');
    expect(text).not.toContain('hmac-sha256:');
    expect(text).not.toContain('sealedState');
    expect(text).not.toContain('accountId');
    expect(text).not.toContain('acc-1');
    expect(text).not.toContain('Retire pricing.');
    expect(text).not.toContain('sealedItems');
    expect(text).not.toContain('sealedAt');
    expect(text).not.toContain('summary');
    expect(text).not.toContain('reason');
    expect(text).not.toContain('https://');
  }
  expect(Object.keys(get.decisions[0]).sort()).toEqual(['decisionId', 'pageId', 'status']);
  expect(Object.keys(verify.decisions[0]).sort()).toEqual(['decisionId', 'pageId', 'status']);
  expect(Array.isArray(list.decisions)).toBe(true);
});

test('mcp fails closed without identity / readability', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  await expect(mcpGetDecision({}, { cloudId: 'cloud-1', extension: context.extension })).rejects.toMatchObject({ code: 'NO_IDENTITY' });
  apiMock.authorize.mockImplementation(() => ({ onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => false) })) }));
  const r = await mcpVerifyDecision({}, context);
  expect(r.decisions).toHaveLength(0);
});

test('kvs.transact version check + per-actor index written; secret separate', async () => {
  await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
  const keys = Array.from(kvsMock.__store.keys());
  expect(keys.some((k) => k.startsWith('seal:v1:viewer:'))).toBe(true);
  expect(keys.some((k) => k.startsWith('seal:v1:meta:'))).toBe(true);
  expect(Array.from(kvsMock.__secrets.keys()).some((k) => k.startsWith('seal:v1:page:'))).toBe(true);
});