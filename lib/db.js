// Server-only Data Access Layer. Never import from a Client Component.
// MongoDB is the primary backend; the JSON file backend is development-only.
// The `mongodb` module (native bson bindings) is loaded lazily, only when
// MONGODB_URI is configured, so the file backend keeps cold starts light.
import { promises as fs } from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

let mongodbModule;
async function getMongoModule() {
  if (!mongodbModule) mongodbModule = await import('mongodb');
  return mongodbModule;
}

const ID_FIELDS = new Set([
  '_id', 'userId', 'reporterId', 'reviewedBy', 'actorId', 'targetId',
  'moderatorId', 'ownerId', 'actor', 'target',
]);
const HEX_ID = /^[a-f0-9]{24}$/i;

const configured = (process.env.DATA_BACKEND || '').toLowerCase();
export const backend = configured === 'mongodb' || configured === 'file'
  ? configured
  : process.env.MONGODB_URI
    ? 'mongodb'
    : 'file';

const DB_NAME = process.env.MONGODB_DB || 'scamsathi';
const DATA_DIR = process.env.SCAMSATHI_DATA_DIR || path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'db.json');

export function newId() {
  // 24 hex characters, same shape as ObjectId hex strings, generated without
  // loading the mongodb native module.
  return crypto.randomBytes(12).toString('hex');
}

export async function toRef(value) {
  if (value == null) return null;
  if (typeof value === 'object') return value.toString();
  if (backend === 'mongodb' && HEX_ID.test(value)) {
    const { ObjectId } = await getMongoModule();
    return new ObjectId(value);
  }
  return value;
}

async function normalizeFilter(filter = {}) {
  const result = { ...filter };
  for (const key of ID_FIELDS) {
    const value = result[key];
    if (typeof value === 'string' && HEX_ID.test(value)) {
      result[key] = await toRef(value);
    }
  }
  return result;
}

const INDEXES = {
  users: [
    [{ email: 1 }, { unique: true }],
    [{ role: 1, status: 1 }],
    [{ createdAt: -1 }],
  ],
  sessions: [
    [{ tokenHash: 1 }, { unique: true }],
    [{ expiresAt: 1 }, { expireAfterSeconds: 0 }],
    [{ userId: 1 }],
  ],
  analyses: [
    [{ userId: 1, createdAt: -1 }],
    [{ riskLevel: 1, createdAt: -1 }],
    [{ category: 1, createdAt: -1 }],
    [{ inputHash: 1, userId: 1 }],
  ],
  scam_reports: [
    [{ status: 1, createdAt: -1 }],
    [{ reporterId: 1, createdAt: -1 }],
    [{ fingerprint: 1 }],
    [{ category: 1, status: 1 }],
  ],
  threat_intelligence: [
    [{ domain: 1 }, { unique: true, partialFilterExpression: { domain: { $type: 'string' } } }],
    [{ category: 1, dateReported: -1 }],
    [{ verificationStatus: 1 }],
  ],
  saved_threats: [[{ userId: 1, createdAt: -1 }]],
  safety_articles: [[{ slug: 1 }, { unique: true }], [{ category: 1, published: 1 }]],
  moderation_logs: [[{ reportId: 1, createdAt: -1 }]],
  audit_logs: [[{ createdAt: -1 }], [{ actorId: 1, createdAt: -1 }]],
  uploads: [[{ userId: 1, createdAt: -1 }]],
  system_settings: [[{ key: 1 }, { unique: true }]],
};

let clientPromise;

async function ensureIndexes(db) {
  await Promise.all(
    Object.entries(INDEXES).map(async ([name, indexes]) => {
      const collection = db.collection(name);
      for (const [keys, options] of indexes) {
        try {
          await collection.createIndex(keys, options);
        } catch (error) {
          console.error(`Index creation failed for ${name}:`, error.message);
        }
      }
    }),
  );
}

async function getMongo() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required when DATA_BACKEND=mongodb');
  }
  if (!clientPromise) {
    const { MongoClient } = await getMongoModule();
    clientPromise = new MongoClient(process.env.MONGODB_URI, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    })
      .connect()
      .then(async (client) => {
        await ensureIndexes(client.db(DB_NAME));
        return client;
      })
      .catch((error) => {
        clientPromise = null;
        throw error;
      });
  }
  const client = await clientPromise;
  return client.db(DB_NAME);
}

// ---------- File backend (development only) ----------

let statePromise;
let writeQueue = Promise.resolve();

async function readState() {
  if (!statePromise) {
    statePromise = fs.readFile(DATA_FILE, 'utf8')
      .then((raw) => JSON.parse(raw))
      .catch((error) => {
        if (error.code === 'ENOENT') return { collections: {} };
        throw error;
      });
  }
  return statePromise;
}

async function persist(state) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const temp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temp, JSON.stringify(state, null, 2), 'utf8');
  await fs.rename(temp, DATA_FILE);
}

function queueWrite(mutator) {
  const operation = writeQueue.then(async () => {
    const state = await readState();
    state.collections = state.collections || {};
    const result = await mutator(state);
    await persist(state);
    return result;
  });
  writeQueue = operation.then(() => undefined, () => undefined);
  return operation;
}

function collectionOf(state, name) {
  if (!state.collections[name]) state.collections[name] = [];
  return state.collections[name];
}

function getPath(object, key) {
  return key.split('.').reduce((current, part) => (current == null ? undefined : current[part]), object);
}

function setPath(object, key, value) {
  const parts = key.split('.');
  let target = object;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!target[parts[i]] || typeof target[parts[i]] !== 'object') target[parts[i]] = {};
    target = target[parts[i]];
  }
  target[parts[parts.length - 1]] = value;
}

function sameValue(actual, expected, key) {
  if (ID_FIELDS.has(key)) return String(actual) === String(expected);
  if (actual instanceof Date || expected instanceof Date) {
    const a = new Date(actual).getTime();
    const b = new Date(expected).getTime();
    return a === b;
  }
  return actual === expected;
}

function matches(document, filter = {}) {
  return Object.entries(filter).every(([key, condition]) => {
    if (key === '$or') return Array.isArray(condition) && condition.some((sub) => matches(document, sub));
    if (key === '$and') return Array.isArray(condition) && condition.every((sub) => matches(document, sub));
    const actual = getPath(document, key);

    if (condition && typeof condition === 'object' && !Array.isArray(condition) && !(condition instanceof Date)) {
      return Object.entries(condition).every(([operator, expected]) => {
        switch (operator) {
          case '$in': return Array.isArray(expected) && expected.some((value) => sameValue(actual, value, key));
          case '$nin': return Array.isArray(expected) && !expected.some((value) => sameValue(actual, value, key));
          case '$ne': return !sameValue(actual, expected, key);
          case '$exists': return (actual !== undefined) === Boolean(expected);
          case '$gte': return actual >= expected;
          case '$gt': return actual > expected;
          case '$lte': return actual <= expected;
          case '$lt': return actual < expected;
          case '$regex': return new RegExp(expected, condition.$options || '').test(String(actual ?? ''));
          case '$options': return true;
          default: return sameValue(actual, condition, key);
        }
      });
    }
    return sameValue(actual, condition, key);
  });
}

function applyUpdate(document, update = {}) {
  const next = structuredClone(document);
  if (update.$set) for (const [key, value] of Object.entries(update.$set)) setPath(next, key, value);
  if (update.$unset) for (const key of Object.keys(update.$unset)) setPath(next, key, undefined);
  if (update.$inc) {
    for (const [key, value] of Object.entries(update.$inc)) setPath(next, key, (getPath(next, key) || 0) + value);
  }
  if (update.$push) {
    for (const [key, value] of Object.entries(update.$push)) {
      const current = getPath(next, key);
      setPath(next, key, [...(Array.isArray(current) ? current : []), value]);
    }
  }
  if (update.$addToSet) {
    for (const [key, value] of Object.entries(update.$addToSet)) {
      const current = getPath(next, key) || [];
      if (!current.some((item) => sameValue(item, value, key))) setPath(next, key, [...current, value]);
    }
  }
  if (update.$pull) {
    for (const [key, value] of Object.entries(update.$pull)) {
      const current = getPath(next, key) || [];
      setPath(next, key, current.filter((item) => !sameValue(item, value, key)));
    }
  }
  return next;
}

function sortDocuments(documents, sort = {}) {
  const entries = Object.entries(sort);
  if (!entries.length) return documents;
  return [...documents].sort((a, b) => {
    for (const [key, direction] of entries) {
      const left = getPath(a, key);
      const right = getPath(b, key);
      if (left === right) continue;
      const result = left == null ? -1 : right == null ? 1 : left < right ? -1 : 1;
      return result * (direction === -1 ? -1 : 1);
    }
    return 0;
  });
}

export function serialize(document) {
  if (!document) return null;
  const { _id, ...rest } = document;
  const clean = {};
  for (const [key, value] of Object.entries(rest)) {
    if (value && typeof value === 'object' && value._bsontype === 'ObjectId') {
      clean[key] = String(value);
    } else {
      clean[key] = value;
    }
  }
  return { id: String(_id ?? rest.id), ...clean };
}

// ---------- Shared repository API ----------

export async function insertOne(name, document) {
  const _id = await toRef(document._id || newId());
  const doc = { _id, ...document };
  if (backend === 'mongodb') {
    const db = await getMongo();
    await db.collection(name).insertOne(doc);
    return serialize(doc);
  }
  return queueWrite((state) => {
    const stored = { ...doc, _id: String(doc._id) };
    collectionOf(state, name).push(stored);
    return serialize(stored);
  });
}

export async function findOne(name, filter = {}) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    return serialize(await db.collection(name).findOne(normalized));
  }
  const state = await readState();
  return serialize(collectionOf(state, name).find((doc) => matches(doc, normalized)) || null);
}

export async function findMany(name, { filter = {}, sort = {}, skip = 0, limit = 50 } = {}) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    const cursor = db.collection(name).find(normalized).sort(Object.fromEntries(Object.entries(sort))).skip(skip).limit(limit);
    return (await cursor.toArray()).map(serialize);
  }
  const state = await readState();
  const found = collectionOf(state, name).filter((doc) => matches(doc, normalized));
  return sortDocuments(found, sort).slice(skip, skip + limit).map(serialize);
}

export async function count(name, filter = {}) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    return db.collection(name).countDocuments(normalized);
  }
  const state = await readState();
  return collectionOf(state, name).filter((doc) => matches(doc, normalized)).length;
}

export async function updateOne(name, filter, update) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    const result = await db.collection(name).updateOne(normalized, update);
    return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
  }
  return queueWrite((state) => {
    const list = collectionOf(state, name);
    const index = list.findIndex((doc) => matches(doc, normalized));
    if (index === -1) return { matchedCount: 0, modifiedCount: 0 };
    const before = JSON.stringify(list[index]);
    list[index] = applyUpdate(list[index], update);
    return {
      matchedCount: 1,
      modifiedCount: before === JSON.stringify(list[index]) ? 0 : 1,
    };
  });
}

export async function updateMany(name, filter, update) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    const result = await db.collection(name).updateMany(normalized, update);
    return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
  }
  return queueWrite((state) => {
    const documents = collectionOf(state, name).filter((doc) => matches(doc, normalized));
    let modifiedCount = 0;
    for (const document of documents) {
      const before = JSON.stringify(document);
      const updated = applyUpdate(document, update);
      if (before !== JSON.stringify(updated)) modifiedCount += 1;
      Object.assign(document, updated);
    }
    return { matchedCount: documents.length, modifiedCount };
  });
}

export async function deleteOne(name, filter) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    const result = await db.collection(name).deleteOne(normalized);
    return { deletedCount: result.deletedCount };
  }
  return queueWrite((state) => {
    const list = collectionOf(state, name);
    const index = list.findIndex((doc) => matches(doc, normalized));
    if (index === -1) return { deletedCount: 0 };
    list.splice(index, 1);
    return { deletedCount: 1 };
  });
}

export async function groupCount(name, field, filter = {}) {
  const normalized = await normalizeFilter(filter);
  if (backend === 'mongodb') {
    const db = await getMongo();
    const pipeline = [{ $match: normalized }];
    if (field === 'category' || field === 'tags') {
      pipeline.push({ $unwind: `$${field}` });
      pipeline.push({ $group: { _id: `$${field}`, count: { $sum: 1 } } });
    } else {
      pipeline.push({ $group: { _id: `$${field}`, count: { $sum: 1 } } });
    }
    const rows = await db.collection(name).aggregate(pipeline).toArray();
    return Object.fromEntries(rows.map((row) => [String(row._id ?? 'unknown'), row.count]));
  }
  const state = await readState();
  const result = {};
  for (const doc of collectionOf(state, name).filter((item) => matches(item, normalized))) {
    const values = Array.isArray(doc[field]) ? doc[field] : [doc[field] ?? 'unknown'];
    for (const value of values) result[String(value)] = (result[String(value)] || 0) + 1;
  }
  return result;
}

export async function dbInfo() {
  return { backend, database: backend === 'mongodb' ? DB_NAME : 'local development store' };
}

export async function resetDevelopmentStore() {
  if (backend !== 'file') throw new Error('Development store reset is only available with the file backend');
  statePromise = Promise.resolve({ collections: {} });
  await persist(await statePromise);
}
