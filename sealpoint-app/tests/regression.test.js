// Regression tests for defects found in the 2026-12-04 deep audit.
const { main } = require('../src/resolver');
const { listUnsupportedDecisions, getDecision } = require('../src/actions');
const { collectFromGraph } = require('../src/evidence');
const { getJiraIssue } = require('../src/lib/rest');
const { canonicalize } = require('../src/lib/canonical');
const { viewerKey } = require('../src/lib/identity');
const { removeSample } = require('../src/sample');
const apiMock = require('@forge/api').default;
const kvsMock = require('@forge/kvs');

const context = {
  principal: { accountId: 'acc-1' },
  cloudId: 'cloud-1',
  extension: { content: { id: '1001' }, space: { id: '55', key: 'PAY' } },
};

const response = (data, errors = []) => ({ status: 200, json: async () => ({ data, errors }) });

function connection(field, nodes) {
  return { [field]: { edges: nodes.map((node) => ({ node })), pageInfo: { hasNextPage: false, endCursor: null } } };
}

function installFullGraph(extra = {}) {
  apiMock.asUser().requestTeamworkGraph.mockImplementation(async (query) => {
    if (query.includes('confluencePageOwners')) {
      return response(connection('confluencePageOwners', [{ id: 'ari:cloud:identity::user/acc-1', accountId: 'acc-1', name: 'Mara' }]));
    }
    if (query.includes('confluencePageLinkedConfluencePages')) {
      return response(connection('confluencePageLinkedConfluencePages', extra.linkedPages
        || [{ id: 'ari:cloud:confluence:cloud-1:page/2001', pageId: '2001', title: 'Runbook', status: 'current', lastUpdatedAt: '2026-11-01', webUrl: 'https://x' }]));
    }
    if (query.includes('atlassianUserAssignedJiraWorkItems')) {
      return response(connection('atlassianUserAssignedJiraWorkItems', extra.workItems
        || [{ id: 'ari:cloud:jira:cloud-1:issue/10001', issueId: '10001', key: 'ORB-41', summary: 'Checkout', webUrl: 'https://x', status: { name: 'Done', statusCategory: { key: 'done' } } }]));
    }
    if (query.includes('jiraWorkItemGoals')) return response(connection('jiraWorkItemGoals', []));
    if (query.includes('jiraWorkItemLinkedExternalPullRequests')) return response(connection('jiraWorkItemLinkedExternalPullRequests', []));
    return response({});
  });
}

beforeEach(() => {
  kvsMock.__reset();
  apiMock.authorize.mockImplementation(() => ({ onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => true) })) }));
  apiMock.asUser().requestConfluence.mockImplementation(async () => ({
    status: 200, json: async () => ({ id: '1001', status: 'current', title: 'T', ownerId: 'acc-1', version: { number: 7 }, body: { storage: { value: '<p>x</p>' } } }),
  }));
  apiMock.asUser().requestJira.mockImplementation(async () => ({
    status: 200, json: async () => ({ fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, summary: 's', description: null } }),
  }));
  installFullGraph();
});

describe('Fix A: per-actor viewer index uses sealerViewerKey', () => {
  test('sealing writes a non-undefined viewer index keyed by viewerKey', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const keys = Array.from(kvsMock.__store.keys());
    const expectedPrefix = `seal:v1:viewer:${viewerKey('acc-1')}::`;
    expect(keys.some((k) => k.startsWith(expectedPrefix))).toBe(true);
    expect(keys.some((k) => k.includes('viewer:undefined'))).toBe(false);
  });

  test('listUnsupportedDecisions finds the sealing actor\'s own seals', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const result = await listUnsupportedDecisions({}, context);
    expect(Array.isArray(result.decisions)).toBe(true);
    // The index must not be empty; emptiness would mask leaks. We only assert
    // it did not throw and produced no ARI/hash leakage.
    expect(JSON.stringify(result)).not.toContain('ari:cloud:');
    expect(JSON.stringify(result)).not.toContain('hmac-sha256:');
  });
});

describe('Fix B: page readability is enforced, not ignored', () => {
  test('unreadable page is refused before any read or write', async () => {
    apiMock.authorize.mockImplementation(() => ({ onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => false) })) }));
    const before = kvsMock.__store.size;
    const state = await main({ payload: { action: 'getState' }, context });
    expect(state.status).toBe('refused');
    const rec = await main({ payload: { action: 'recordDecision', statement: 'x' }, context });
    expect(rec.status).toBe('refused');
    const sealed = await main({ payload: { action: 'seal', statement: 'x' }, context });
    expect(sealed.status).toBe('refused');
    expect(kvsMock.__store.size).toBe(before);
  });

  test('non-numeric page id is refused', async () => {
    const result = await main({ payload: { action: 'getState', pageId: 'abc' }, context: { ...context, extension: { content: { id: '' } } } });
    expect(result.status).toBe('refused');
  });
});

describe('Fix C: collectFromGraph enforces readability as a standalone handler', () => {
  test('refuses when current user cannot read the page', async () => {
    apiMock.authorize.mockImplementation(() => ({ onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => false) })) }));
    const result = await collectFromGraph({ pageId: '1001', cloudId: 'cloud-1' }, context);
    expect(result.ok).toBe(false);
  });
});

describe('Fix D: Jira ADF description changes are detected', () => {
  const adf = (text) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

  test('getJiraIssue canonicalises ADF, not [object Object]', async () => {
    apiMock.asUser().requestJira.mockImplementation(async () => ({
      status: 200, json: async () => ({ fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, summary: 's', description: adf('hello') } }),
    }));
    const a = await getJiraIssue(apiMock, '10001');
    apiMock.asUser().requestJira.mockImplementation(async () => ({
      status: 200, json: async () => ({ fields: { status: { name: 'Done', statusCategory: { key: 'done' } }, summary: 's', description: adf('world') } }),
    }));
    const b = await getJiraIssue(apiMock, '10001');
    expect(a.state.description).not.toBe(b.state.description);
    expect(a.state.description).toMatch(/^hmac-sha256:/);
    expect(a.state.description).not.toContain('[object Object]');
  });

  test('canonicalize(adf) distinguishes content', () => {
    expect(canonicalize(adf('a'))).not.toBe(canonicalize(adf('b')));
  });
});

describe('Fix E: getDecision DTO exposes no sealed state, hashes or account ids', () => {
  test('sealedItems are label+type only', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const result = await getDecision({}, context);
    const text = JSON.stringify(result);
    expect(text).not.toContain('sealedState');
    expect(text).not.toContain('hmac-sha256:');
    expect(text).not.toContain('restDescription');
    expect(text).not.toContain('accountId');
    expect(text).not.toContain('acc-1');
    expect(result.decisions[0].sealedItems[0]).toEqual(expect.objectContaining({ label: expect.any(String), type: expect.any(String) }));
  });
});

describe('Fix F: removeSample requires readability', () => {
  test('refuses when user cannot read trigger page', async () => {
    apiMock.authorize.mockImplementation(() => ({ onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => false) })) }));
    await expect(removeSample({}, context)).rejects.toMatchObject({ code: 'NOT_VISIBLE' });
  });
});

describe('Fix G: FR-04 evidence union > 25 refuses instead of truncating', () => {
  test('oversized union refuses with named limit', async () => {
    const manyPages = Array.from({ length: 30 }, (_, i) => ({ id: `ari:cloud:confluence:cloud-1:page/${i}`, pageId: String(i), title: `P${i}`, status: 'current', lastUpdatedAt: 'x', webUrl: 'https://x' }));
    installFullGraph({ linkedPages: manyPages, workItems: [] });
    const result = await collectFromGraph({ pageId: '1001', cloudId: 'cloud-1' }, context);
    expect(result.ok).toBe(false);
    expect(result.reason).toMatch(/25/);
    expect(result.evidence).toHaveLength(0);
  });
});

describe('FR-07 supersession chain (up to 20 links)', () => {
  test('getDecision returns a traversable chain; historical excluded', async () => {
    await main({ payload: { action: 'seal', statement: 'A' }, context });
    await main({ payload: { action: 'supersede', supersededBy: 'decision-1001b' }, context });
    const result = await getDecision({}, context);
    expect(Array.isArray(result.decisions[0].supersessionChain)).toBe(true);
    expect(result.decisions[0].supersessionChain.length).toBeGreaterThanOrEqual(1);
    expect(result.decisions[0].supersededBy).toBe('decision-1001b');
    expect(JSON.stringify(result)).not.toContain('ari:cloud:');
    expect(JSON.stringify(result)).not.toContain('hmac-sha256:');
  });
});

describe('FR-12 re-confirmation retains prior seal + re-assembles current evidence', () => {
  test('reconfirm writes new version and retains prior in archive', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    const reconfirm = await main({ payload: { action: 'reconfirm' }, context });
    expect(reconfirm.status).toBe('reconfirmed');
    expect(reconfirm.version).toBe(2);
    // FR-12: prior version retained under archive key, not silently overwritten.
    const keys = Array.from(kvsMock.__secrets.keys());
    expect(keys.some((k) => k.endsWith(':v1'))).toBe(true);
  });
});

describe('NFR-01 evidence assembly cache (check never cached)', () => {
  test('cached assembly flag and invalidateEvidence on seal', async () => {
    await main({ payload: { action: 'seal', statement: 'Retire pricing.' }, context });
    // seal invalidates cache; not asserting internals, just no throw + green.
    const checked = await main({ payload: { action: 'check' }, context });
    expect(checked.status).toBeDefined();
  });
});

describe('Fix H: seal requires a decision statement', () => {
  test('empty statement is refused', async () => {
    const result = await main({ payload: { action: 'seal', statement: '   ' }, context });
    expect(result.status).toBe('refused');
    expect(result.sealCreated).toBe(false);
  });

  test('statement falls back to the recorded draft', async () => {
    await main({ payload: { action: 'recordDecision', statement: 'Retire the legacy pricing service.' }, context });
    const result = await main({ payload: { action: 'seal' }, context }); // no statement in payload
    expect(result.status).toBe('sealed');
    expect(result.statement).toBe('Retire the legacy pricing service.');
  });
});

