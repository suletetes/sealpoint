const { canonicalize } = require('../src/lib/canonical');
const { sealFingerprint } = require('../src/lib/hash');
const { compareEvidence, summaryLine, ROW, RESULT } = require('../src/lib/diff');

const evidence = [
  {
    ari: 'ari:cloud:jira:site:issue/10001',
    type: 'jira-work-item',
    label: 'ORB-41',
    url: 'https://example.atlassian.net/browse/ORB-41',
    sealedState: { status: 'Done', version: 3 },
  },
  {
    ari: 'ari:cloud:confluence:site:page/20001',
    type: 'confluence-page',
    label: 'Pricing migration runbook',
    url: 'https://example.atlassian.net/wiki/spaces/PAY/pages/20001',
    sealedState: { version: 7, status: 'current' },
  },
];

describe('canonicalize', () => {
  test('key order does not change the serialisation', () => {
    expect(canonicalize({ b: 1, a: 2 })).toBe(canonicalize({ a: 2, b: 1 }));
  });

  test('undefined fields are ignored', () => {
    expect(canonicalize({ a: 1, b: undefined })).toBe(canonicalize({ a: 1 }));
  });

  test('nested arrays are stable', () => {
    expect(canonicalize([{ z: 1, a: 2 }])).toBe('[{"a":2,"z":1}]');
  });
});

describe('sealFingerprint', () => {
  const base = {
    decisionId: 'decision-1',
    sealedAt: '2026-11-27T12:00:00.000Z',
    version: 1,
    evidence,
  };

  test('is order independent', () => {
    const reversed = { ...base, evidence: [...evidence].reverse() };
    expect(sealFingerprint(base)).toBe(sealFingerprint(reversed));
  });

  test('changes when evidence state changes', () => {
    const changed = {
      ...base,
      evidence: [evidence[0], { ...evidence[1], sealedState: { version: 8, status: 'current' } }],
    };
    expect(sealFingerprint(base)).not.toBe(sealFingerprint(changed));
  });

  test('changes when version changes', () => {
    expect(sealFingerprint(base)).not.toBe(sealFingerprint({ ...base, version: 2 }));
  });
});

describe('compareEvidence', () => {
  test('all ok and equal -> supported', () => {
    const observations = evidence.map((item) => ({ ari: item.ari, status: 'ok', state: item.sealedState }));
    const result = compareEvidence(evidence, observations);
    expect(result.status).toBe(RESULT.SUPPORTED);
    expect(result.changedCount).toBe(0);
    expect(result.unknownCount).toBe(0);
    expect(summaryLine(result)).toBe('All sealed evidence is unchanged.');
  });

  test('reopened issue -> unsupported with named reason', () => {
    const observations = [
      { ari: evidence[0].ari, status: 'ok', state: { status: 'In Progress', version: 3 } },
      { ari: evidence[1].ari, status: 'ok', state: evidence[1].sealedState },
    ];
    const result = compareEvidence(evidence, observations);
    expect(result.status).toBe(RESULT.UNSUPPORTED);
    expect(result.changedCount).toBe(1);
    expect(result.rows[0].status).toBe(ROW.CHANGED);
    expect(result.rows[0].reason).toContain('status: Done -> In Progress');
    expect(summaryLine(result)).toContain('1 of 2 sealed evidence objects changed');
  });

  test('missing observation is unknown, never unchanged', () => {
    const result = compareEvidence(evidence, [
      { ari: evidence[0].ari, status: 'ok', state: evidence[0].sealedState },
    ]);
    expect(result.status).toBe(RESULT.PARTIAL);
    expect(result.rows[1].status).toBe(ROW.UNKNOWN);
    expect(result.unknownCount).toBe(1);
    expect(result.changedCount).toBe(0);
  });

  test('HTTP 200 with errors[] is unknown', () => {
    const result = compareEvidence(evidence, [
      { ari: evidence[0].ari, status: 'ok', state: evidence[0].sealedState },
      { ari: evidence[1].ari, status: 'unknown', errors: ['DataFetchingException'], reason: 'query failed' },
    ]);
    expect(result.rows[1].status).toBe(ROW.UNKNOWN);
    expect(result.rows[1].reason).toBe('query failed');
    expect(result.status).toBe(RESULT.PARTIAL);
  });

  test('empty graph result cannot be read as a change or as safety', () => {
    const result = compareEvidence(evidence, []);
    expect(result.unknownCount).toBe(2);
    expect(result.changedCount).toBe(0);
    expect(result.status).toBe(RESULT.PARTIAL);
  });

  test('10 of 10 injected changes are identified by object', () => {
    const many = Array.from({ length: 10 }, (_, i) => ({
      ari: `ari:cloud:jira:site:issue/${i}`,
      type: 'jira-work-item',
      label: `ORB-${i}`,
      sealedState: { status: 'Done' },
    }));
    const observations = many.map((item) => ({ ari: item.ari, status: 'ok', state: { status: 'In Progress' } }));
    const result = compareEvidence(many, observations);
    expect(result.changedCount).toBe(10);
    expect(result.rows.every((row) => row.status === ROW.CHANGED)).toBe(true);
    expect(result.rows.every((row) => row.reason.includes('ORB-'))).toBe(true);
  });
});
