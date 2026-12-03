const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

function createLocalStorageDb(filePath) {
  const resolvedPath = path.resolve(filePath);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });

  let cache = null;
  let cacheMtimeMs = 0;

  function readStore() {
    if (fs.existsSync(resolvedPath)) {
      const mtimeMs = fs.statSync(resolvedPath).mtimeMs;
      if (cache && mtimeMs === cacheMtimeMs) return cache;
      try {
        const raw = fs.readFileSync(resolvedPath, 'utf8');
        cache = JSON.parse(raw || '{}');
        cacheMtimeMs = mtimeMs;
      } catch {
        cache = {};
      }
    } else if (!cache) {
      cache = {};
    }
    return cache;
  }

  function writeStore(data) {
    cache = data;
    const tmpPath = `${resolvedPath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, resolvedPath);
    cacheMtimeMs = fs.statSync(resolvedPath).mtimeMs;
  }

  function ensureCollection(store, name) {
    if (!store[name] || typeof store[name] !== 'object') {
      store[name] = {};
    }
    return store[name];
  }

  function makeDocSnapshot(id, data) {
    return {
      id,
      exists: data !== undefined,
      data: () => (data === undefined ? undefined : structuredClone(data)),
    };
  }

  function makeDocRef(colName, docId) {
    const id = docId || crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    return {
      id,
      _colName: colName,
      async get() {
        const store = readStore();
        const col = ensureCollection(store, colName);
        return makeDocSnapshot(id, col[id]);
      },
      async set(data, options) {
        const store = readStore();
        const col = ensureCollection(store, colName);
        if (options && options.merge && col[id]) {
          col[id] = { ...col[id], ...structuredClone(data) };
        } else {
          col[id] = structuredClone(data);
        }
        writeStore(store);
      },
      async update(data) {
        const store = readStore();
        const col = ensureCollection(store, colName);
        col[id] = { ...(col[id] || {}), ...structuredClone(data) };
        writeStore(store);
      },
      async delete() {
        const store = readStore();
        const col = ensureCollection(store, colName);
        delete col[id];
        writeStore(store);
      },
    };
  }

  function makeQuery(colName, filters = [], limitCount = null) {
    return {
      where(field, op, value) {
        return makeQuery(colName, [...filters, { field, op, value }], limitCount);
      },
      limit(n) {
        return makeQuery(colName, filters, n);
      },
      async get() {
        const store = readStore();
        const col = ensureCollection(store, colName);
        let docs = [];
        for (const [id, data] of Object.entries(col)) {
          const matches = filters.every((f) => {
            if (f.op === '==') return data[f.field] === f.value;
            return false;
          });
          if (matches) {
            docs.push({
              id,
              ref: makeDocRef(colName, id),
              data: () => structuredClone(data),
            });
          }
        }
        if (limitCount !== null) {
          docs = docs.slice(0, limitCount);
        }
        return {
          empty: docs.length === 0,
          size: docs.length,
          docs,
        };
      },
    };
  }

  return {
    collection(name) {
      return {
        doc(id) {
          return makeDocRef(name, id);
        },
        where(field, op, value) {
          return makeQuery(name, [{ field, op, value }], null);
        },
        limit(n) {
          return makeQuery(name, [], n);
        },
        async get() {
          return makeQuery(name, [], null).get();
        },
      };
    },
    batch() {
      const ops = [];
      return {
        update(ref, data) {
          ops.push(() => ref.update(data));
        },
        set(ref, data) {
          ops.push(() => ref.set(data));
        },
        delete(ref) {
          ops.push(() => ref.delete());
        },
        async commit() {
          for (const fn of ops) await fn();
        },
      };
    },
    async runTransaction(fn) {
      const pendingWrites = [];
      const tx = {
        async get(ref) {
          return ref.get();
        },
        set(ref, data) {
          pendingWrites.push(() => ref.set(data));
        },
        update(ref, data) {
          pendingWrites.push(() => ref.update(data));
        },
        delete(ref) {
          pendingWrites.push(() => ref.delete());
        },
      };
      const result = await fn(tx);
      for (const write of pendingWrites) {
        await write();
      }
      return result;
    },
  };
}

module.exports = {
  createLocalStorageDb,
};
