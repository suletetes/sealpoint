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

module.exports = { default: { asUser, asApp, authorize }, asUser, asApp, authorize };
module.exports.__mocks = { requestTeamworkGraph, requestConfluence, requestJira };
