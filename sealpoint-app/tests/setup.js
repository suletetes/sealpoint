process.env.SEALPOINT_HMAC_SECRET = 'test-secret-with-at-least-16-characters';

jest.setTimeout(10000);

afterEach(() => {
  const kvsMock = require('../__mocks__/@forge/kvs');
  if (kvsMock.__reset) kvsMock.__reset();
  const apiMock = require('../__mocks__/@forge/api').default;
  apiMock.asUser().requestTeamworkGraph.mockReset();
  apiMock.asUser().requestConfluence.mockReset();
  apiMock.asUser().requestJira.mockReset();
  try { require('../src/evidence').clearEvidenceCache(); } catch (error) {}
});
