const requestTeamworkGraph = jest.fn(async () => ({ data: {}, errors: [] }));
const requestConfluence = jest.fn(async () => ({ status: 200, body: {} }));
const requestJira = jest.fn(async () => ({ status: 200, body: {} }));

const asUser = jest.fn(() => ({
  requestTeamworkGraph,
  requestConfluence,
  requestJira,
}));

const asApp = jest.fn(() => ({
  requestConfluence,
  requestJira,
}));

const authorize = jest.fn(() => ({
  onConfluenceContent: jest.fn(() => ({ canRead: jest.fn(async () => true) })),
}));

// Mirrors @forge/api's route tag: return the interpolated path string.
const route = (strings, ...values) => strings.reduce(
  (acc, part, index) => acc + part + (index < values.length ? encodeURIComponent(String(values[index])) : ''),
  '',
);

const api = { asUser, asApp, authorize, route };

module.exports = { default: api, asUser, asApp, authorize, route };
module.exports.__mocks = { requestTeamworkGraph, requestConfluence, requestJira };
