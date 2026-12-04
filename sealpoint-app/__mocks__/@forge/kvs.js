const store = new Map();
const secrets = new Map();

const WhereConditions = {
  beginsWith: (value) => ({ kind: 'beginsWith', value }),
};

const query = jest.fn(() => {
  let condition = null;
  let limit = 10;
  let cursor = null;
  const builder = {
    where(field, cond) {
      condition = cond;
      return builder;
    },
    limit(value) {
      limit = value;
      return builder;
    },
    cursor(value) {
      cursor = value;
      return builder;
    },
    async getMany() {
      let keys = Array.from(store.keys()).sort();
      if (condition?.kind === 'beginsWith') {
        keys = keys.filter((key) => key.startsWith(condition.value));
      }
      const start = cursor ? keys.indexOf(cursor) + 1 : 0;
      const slice = keys.slice(start, start + limit);
      return {
        results: slice.map((key) => ({ key, value: store.get(key) })),
        nextCursor: start + limit < keys.length ? slice[slice.length - 1] : null,
      };
    },
  };
  return builder;
});

const kvs = {
  set: jest.fn(async (key, value, options) => { if (options?.keyPolicy === 'FAIL_IF_EXISTS' && store.has(key)) { throw new Error('key already exists'); } store.set(key, value); }),
  get: jest.fn(async (key) => store.get(key)),
  delete: jest.fn(async (key) => { store.delete(key); }),
  setSecret: jest.fn(async (key, value, options) => { if (options?.keyPolicy === 'FAIL_IF_EXISTS' && secrets.has(key)) { throw new Error('key already exists'); } secrets.set(key, value); }),
  getSecret: jest.fn(async (key) => secrets.get(key)),
  deleteSecret: jest.fn(async (key) => { secrets.delete(key); }),
  query,
  transact: jest.fn(() => {
    const ops = [];
    const builder = {
      set(key, value) { ops.push({ type: 'set', key, value }); return builder; },
      delete(key) { ops.push({ type: 'delete', key }); return builder; },
      async execute() {
        for (const op of ops) {
          if (op.type === 'set') store.set(op.key, op.value);
          else store.delete(op.key);
        }
      },
    };
    return builder;
  }),
};

module.exports = { kvs, WhereConditions };
module.exports.__store = store;
module.exports.__secrets = secrets;
module.exports.__reset = () => { store.clear(); secrets.clear(); query.mockClear(); };
