// Local, single-process persistence for the offline edition.
// Only implement the queries used by the SmartCRM server. No network or database driver.
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  existsSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { connectToMongoDB, createIndexes, closeConnection } from './mongodb.js';

const names = [
  'users',
  'sessions',
  'products',
  'photos',
  'orders',
  'leads',
  'tickets',
  'reviews',
  'tasks',
  'shifts',
  'leaves',
  'payslips',
  'suppliers',
  'purchases',
  'settings',
  'notifications',
  'audit',
];
const unique = {
  users: [['email']],
  shifts: [
    ['userId', 'date'],
    ['userId', 'open'],
  ],
  payslips: [['userId', 'month']],
  products: [['sku']],
  orders: [['userId', 'requestKey'], ['bankRef']],
};

const isMongoConfigured = () =>
  Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.startsWith('mongodb'));

function validate(name, rows) {
  for (const keys of [['_id'], ...(unique[name] || [])]) {
    const seen = new Set();
    for (const row of rows) {
      if (keys.includes('open') && !row.open) continue;
      if (keys.some((key) => row[key] === undefined)) {
        if (keys.includes('_id')) throw new Error('Missing record ID');
        continue;
      }
      const value = JSON.stringify(keys.map((k) => row[k]));
      if (seen.has(value))
        throw Object.assign(new Error('Duplicate record'), {
          code: 11000,
          keyPattern: Object.fromEntries(keys.map((k) => [k, 1])),
        });
      seen.add(value);
    }
  }
}

function field(row, path) {
  return path.split('.').reduce((o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined), row);
}
function fits(row, filter = {}) {
  return Object.entries(filter).every(([key, criterion]) => {
    if (key === '$or') return criterion.some((part) => fits(row, part));
    const value = field(row, key);
    if (criterion === null || typeof criterion !== 'object') return value === criterion;
    return Object.entries(criterion).every(([op, target]) => {
      switch (op) {
        case '$ne':
          return value !== target;
        case '$exists':
          return (value !== undefined) === target;
        case '$in':
          return target.includes(value);
        case '$gt':
          return value > target;
        case '$gte':
          return value >= target;
        case '$lte':
          return value <= target;
        default:
          throw new Error('Unsupported filter');
      }
    });
  });
}
function project(row, { projection = {} } = {}) {
  if (!row) return null;
  const inclusive = Object.values(projection).includes(1);
  const result = Object.fromEntries(
    Object.entries(row).filter(([k]) =>
      inclusive ? projection[k] === 1 || (k === '_id' && projection[k] !== 0) : projection[k] !== 0,
    ),
  );
  return structuredClone(result);
}
function changed(row, updates, inserting = false) {
  const copy = structuredClone(row);
  for (const [op, fields] of Object.entries(updates)) {
    if (op === '$setOnInsert' && !inserting) continue;
    for (const [path, value] of Object.entries(fields)) {
      const parts = path.split('.');
      if (parts.some((k) => ['__proto__', 'prototype', 'constructor'].includes(k)))
        throw new Error('Invalid field');
      const key = parts.pop();
      let dest = copy;
      for (const part of parts) dest = dest[part] ??= {};
      switch (op) {
        case '$setOnInsert':
        case '$set':
          dest[key] = structuredClone(value);
          break;
        case '$unset':
          delete dest[key];
          break;
        case '$inc':
          dest[key] = (dest[key] ?? 0) + value;
          break;
        case '$pull':
          dest[key] = (dest[key] || []).filter((x) => x !== value);
          break;
        case '$addToSet':
          if (!(dest[key] ??= []).includes(value)) dest[key].push(value);
          break;
        default:
          throw new Error('Unsupported update');
      }
    }
  }
  return copy;
}

function group(read, write) {
  function update(filter, changes, options = {}, many = false) {
    const rows = read().slice();
    let first = null,
      after = null,
      count = 0;
    for (let i = 0; i < rows.length; i++) {
      if (!fits(rows[i], filter)) continue;
      first ??= rows[i];
      rows[i] = changed(rows[i], changes);
      after ??= rows[i];
      count++;
      if (!many) break;
    }
    if (!count && options.upsert) {
      after = changed(filter, changes, true);
      rows.push(after);
    }
    if (after) write(rows);
    return { first, after, modifiedCount: count, matchedCount: count };
  }
  function remove(filter, many = false) {
    let first = null;
    const rows = read().filter((row) => {
      if ((first && !many) || !fits(row, filter)) return true;
      first ??= row;
      return false;
    });
    if (first) write(rows);
    return first;
  }
  return {
    async countDocuments(filter) {
      return read().filter((row) => fits(row, filter)).length;
    },
    async findOne(filter, options) {
      return project(
        read().find((row) => fits(row, filter)),
        options,
      );
    },
    find(filter, options) {
      let rows = read().filter((row) => fits(row, filter));
      return {
        sort(spec) {
          const [[key, dir]] = Object.entries(spec);
          rows.sort((a, b) =>
            a[key] === b[key] ? 0 : a[key] > b[key] ? dir : a[key] < b[key] ? -dir : 0,
          );
          return this;
        },
        limit(n) {
          if (n > 0) rows = rows.slice(0, n);
          return this;
        },
        async toArray() {
          return rows.map((row) => project(row, options));
        },
        async *[Symbol.asyncIterator]() {
          for (const row of rows) yield project(row, options);
        },
      };
    },
    async insertOne(row) {
      write([...read(), structuredClone(row)]);
    },
    async insertMany(rows) {
      write([...read(), ...structuredClone(rows)]);
    },
    async updateOne(...args) {
      return update(...args);
    },
    async updateMany(filter, changes) {
      return update(filter, changes, {}, true);
    },
    async findOneAndUpdate(filter, changes, options = {}) {
      const { first, after } = update(filter, changes, options);
      return project(options.returnDocument === 'after' ? after : first, options);
    },
    async deleteOne(filter) {
      remove(filter);
    },
    async deleteMany(filter) {
      remove(filter, true);
    },
    async findOneAndDelete(filter) {
      return project(remove(filter));
    },
  };
}

function lockFolder(dir) {
  const lock = join(dir, 'running.lock');
  const token = process.pid + ' ' + randomUUID();
  const create = () => writeFileSync(lock, token, { flag: 'wx', mode: 0o600 });
  try {
    create();
  } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    const pid = Number(readFileSync(lock, 'utf8').split(' ')[0]);
    let active = true;
    if (Number.isSafeInteger(pid) && pid > 0) {
      try {
        process.kill(pid, 0);
      } catch (err) {
        active = err.code !== 'ESRCH';
      }
    }
    if (active)
      throw new Error(
        'SmartCRM is already open. Use the existing window or stop it with Ctrl+C first.',
      );
    unlinkSync(lock);
    create();
  }
  const release = () => {
    process.off('exit', release);
    try {
      if (readFileSync(lock, 'utf8') === token) unlinkSync(lock);
    } catch {}
  };
  process.once('exit', release);
  return release;
}

function load(file) {
  if (!file || !existsSync(file)) return Object.fromEntries(names.map((name) => [name, []]));
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'), (_, v) =>
      v && typeof v === 'object' && typeof v.$date === 'string' ? new Date(v.$date) : v,
    );
    for (const name of names) {
      if (!Array.isArray(data[name])) throw new Error('Invalid file');
      validate(name, data[name]);
    }
    return data;
  } catch {
    throw new Error(
      'Cannot read data/smartcrm.json. Your file was left untouched. Check permissions or restore a known good backup.',
    );
  }
}
export function recentOrders(dir = resolve('data')) {
  return load(join(dir, 'smartcrm.json'))
    .orders.sort((a, b) => b.created - a.created)
    .slice(0, 10)
    .map(({ _id, created, total, method, payment, status }) => ({
      order: _id,
      date: created.toLocaleString('en-IN'),
      INR: total,
      method,
      payment,
      status,
    }));
}
export async function connect(dir = undefined) {
  // Use MongoDB Atlas when default persistence is requested and MONGODB_URI is configured.
  if (dir === undefined && isMongoConfigured()) {
    const db = await connectToMongoDB();
    await createIndexes(db);

    // Return MongoDB collections with similar interface
    const collections = {};
    for (const name of names) {
      collections[name] = db.collection(name);
    }

    return {
      ...collections,
      close: closeConnection,
    };
  }

  // Local file-based or in-memory storage
  const targetDir = dir === undefined ? resolve('data') : dir;
  const file = targetDir && join(targetDir, 'smartcrm.json');
  if (targetDir) mkdirSync(targetDir, { recursive: true, mode: 0o700 });
  const unlock = targetDir ? lockFolder(targetDir) : () => {};
  let state;
  try {
    state = load(file);
  } catch (e) {
    unlock();
    throw e;
  }
  state.sessions = state.sessions.filter((s) => s.until > new Date());
  let closed = false;
  function write(name, rows) {
    if (closed) throw new Error('File closed');
    if (name === 'sessions') rows = rows.filter((s) => s.until > new Date());
    validate(name, rows);
    const next = { ...state, [name]: rows };
    if (file) {
      // Write a complete new snapshot before replacing the previous one.
      const temp = file + '.' + randomUUID() + '.tmp';
      const json = JSON.stringify(
        next,
        function (k, v) {
          return this[k] instanceof Date ? { $date: v } : v;
        },
        2,
      );
      try {
        writeFileSync(temp, json, { flag: 'wx', mode: 0o600, flush: true });
        renameSync(temp, file);
      } catch (e) {
        try {
          unlinkSync(temp);
        } catch {}
        throw e;
      }
    }
    state = next;
  }
  return {
    ...Object.fromEntries(
      names.map((name) => [
        name,
        group(
          () => state[name],
          (rows) => write(name, rows),
        ),
      ]),
    ),
    close() {
      if (!closed) {
        closed = true;
        unlock();
      }
    },
  };
}
