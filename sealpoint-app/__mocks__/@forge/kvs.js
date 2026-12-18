const store = new Map();
const secrets = new Map();

const WhereConditions = {
  beginsWith: (value) => ({ kind: 'beginsWith', value }),
};

// Filter + FilterConditions (Custom Entity transactions / kvs.transact)
class Filter {
  constructor(items = []) { this.items = items; }
  and(field, condition) { this.items.push({ field, condition, op: 'and' }); return this; }
  or(field, condition) { this.items.push({ field, condition, op: 'or' }); return this; }
  filters() { return this.items; }
  operator() { return 'and'; }
}
const FilterConditions = {
  beginsWith: (value) => ({ condition: 'BEGINS_WITH', values: [value] }),
  between: (a, b) => ({ condition: 'BETWEEN', values: [a, b] }),
  contains: (value) => ({ condition: 'CONTAINS', values: [value] }),
  notContains: (value) => ({ condition: 'NOT_CONTAINS', values: [value] }),
  equalTo: (value) => ({ condition: 'EQUAL_TO', values: [value] }),
  notEqualTo: (value) => ({ condition: 'NOT_EQUAL_TO', values: [value] }),
  exists: () => ({ condition: 'EXISTS', values: [true] }),
  notExists: () => ({ condition: 'NOT_EXISTS', values: [true] }),
  greaterThan: (value) => ({ condition: 'GREATER_THAN', values: [value] }),
  greaterThanEqualTo: (value) => ({ condition: 'GREATER_THAN_EQUAL_TO', values: [value] }),
  lessThan: (value) => ({ condition: 'LESS_THAN', values: [value] }),
  lessThanEqualTo: (value) => ({ condition: 'LESS_THAN_EQUAL_TO', values: [value] }),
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

module.exports = { kvs, WhereConditions, Filter, FilterConditions };
module.exports.__store = store;
module.exports.__secrets = secrets;
module.exports.__reset = () => { store.clear(); secrets.clear(); query.mockClear(); };
