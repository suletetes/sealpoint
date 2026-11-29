const registry = new Map();

const invoke = jest.fn(async (functionKey, payload) => {
  const handler = registry.get(functionKey);
  if (!handler) throw new Error(`No mock handler for ${functionKey}`);
  return handler(payload || {});
});

const view = {
  getContext: jest.fn(async () => ({
    extension: { content: { id: '1001' }, space: { key: 'PAY' } },
    accountId: 'test-account',
  })),
};

const showFlag = jest.fn(async () => undefined);

module.exports = { invoke, view, showFlag, registry };
module.exports.__reset = () => { registry.clear(); invoke.mockClear(); view.getContext.mockClear(); };
