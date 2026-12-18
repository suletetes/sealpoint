const { writeSeal } = require('../src/lib/kvs');
const forgeKvs = require('@forge/kvs');
const kvsMock = forgeKvs.kvs;

const defaultTransact = kvsMock.transact.getMockImplementation();

afterEach(() => {
  kvsMock.transact.mockImplementation(defaultTransact);
  forgeKvs.__reset && forgeKvs.__reset();
});

test('optimistic-lock conflict surfaces CONDITIONAL_CHECK_FAILED', async () => {
  kvsMock.transact.mockImplementationOnce(() => ({
    set() { return this; },
    async execute() {
      const error = new Error('conditional check failed');
      error.code = 'CONDITIONAL_CHECK_FAILED';
      throw error;
    },
  }));

  await expect(writeSeal({
    pageId: '1001',
    decisionId: 'decision-1',
    version: 1,
    status: 'sealed',
    sealerViewerKey: 'viewer-1',
  })).rejects.toMatchObject({ code: 'CONDITIONAL_CHECK_FAILED' });
});

test('clean transaction writes the viewer index and version entity', async () => {
  const record = {
    pageId: '1002', decisionId: 'decision-2', version: 1,
    status: 'sealed', sealerViewerKey: 'viewer-2',
  };
  await writeSeal(record);
  expect(kvsMock.transact).toHaveBeenCalled();
  expect(await kvsMock.get('seal:v1:viewer:viewer-2::decision-2')).toMatchObject({
    decisionId: 'decision-2', pageId: '1002', state: 'sealed',
  });
});
