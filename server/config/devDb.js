/**
 * Dev-mode in-memory database with JSON file persistence.
 * Mimics the basic Firestore API surface used by the routes:
 *   db.collection(name).doc(id).get/set/update
 *   db.collection(name).add(data)
 *   db.collection(name).where(...).get()
 *   db.collection(name).orderBy(...).get()
 *   db.collection(name).limit(n).get()
 *
 * Data is persisted to ./data/dev-db.json on write.
 */

const fs = require('fs');
const path = require('path');

const DATA_PATH = path.join(__dirname, '..', 'data', 'dev-db.json');

// Load from disk or start empty
let _store = {};
try {
  if (fs.existsSync(DATA_PATH)) {
    _store = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
  }
} catch {
  _store = {};
}

const persist = () => {
  try {
    fs.mkdirSync(path.dirname(DATA_PATH), { recursive: true });
    fs.writeFileSync(DATA_PATH, JSON.stringify(_store, null, 2));
  } catch (e) {
    console.error('DevDB persist error:', e.message);
  }
};

const getCollection = (name) => {
  if (!_store[name]) _store[name] = {};
  return _store[name];
};

// DocRef must be defined first since FakeDoc constructor references it
class DocRef {
  constructor(colName, id) {
    this._colName = colName;
    this.id = id;
    this.ref = this; // self-reference for compatibility
  }

  async get() {
    const col = getCollection(this._colName);
    return new FakeDoc(this._colName, this.id, col[this.id] || null);
  }

  async set(data) {
    const col = getCollection(this._colName);
    col[this.id] = { ...data };
    persist();
  }

  async update(data) {
    const col = getCollection(this._colName);
    if (!col[this.id]) col[this.id] = {};
    Object.assign(col[this.id], data);
    persist();
  }

  async delete() {
    const col = getCollection(this._colName);
    delete col[this.id];
    persist();
  }
}

// Simulate a Firestore DocumentSnapshot
class FakeDoc {
  constructor(colName, id, data) {
    this.id = id;
    this.exists = data !== undefined && data !== null;
    this._data = data || null;
    // Expose a .ref so that doc.ref.update() / doc.ref.set() work
    this.ref = new DocRef(colName, id);
  }
  data() { return this._data; }
  get(field) { return this._data?.[field]; }
}

// Simulate a Firestore QuerySnapshot
class FakeQuery {
  constructor(docs) {
    this.docs = docs;
    this.empty = docs.length === 0;
    this.size = docs.length;
    this.forEach = (fn) => docs.forEach(fn);
  }
}

// Chained query builder
class CollectionRef {
  constructor(name) {
    this._name = name;
    this._filters = [];
    this._orderField = null;
    this._orderDir = 'asc';
    this._limitN = Infinity;
  }

  doc(id) {
    return new DocRef(this._name, id);
  }

  async add(data) {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const col = getCollection(this._name);
    col[id] = { ...data };
    persist();
    return new DocRef(this._name, id);
  }

  where(field, op, value) {
    const clone = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
    clone._filters = [...this._filters, { field, op, value }];
    return clone;
  }

  orderBy(field, dir = 'asc') {
    const clone = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
    clone._orderField = field;
    clone._orderDir = dir;
    return clone;
  }

  limit(n) {
    const clone = Object.assign(Object.create(Object.getPrototypeOf(this)), this);
    clone._limitN = n;
    return clone;
  }

  async get() {
    const col = getCollection(this._name);
    let entries = Object.entries(col).map(([id, data]) => ({ id, data }));

    // Apply filters
    for (const { field, op, value } of this._filters) {
      entries = entries.filter(({ data }) => {
        if (op === '==') return data[field] === value;
        if (op === '!=') return data[field] !== value;
        if (op === '>') return data[field] > value;
        if (op === '<') return data[field] < value;
        if (op === '>=') return data[field] >= value;
        if (op === '<=') return data[field] <= value;
        if (op === 'in') return Array.isArray(value) && value.includes(data[field]);
        return true;
      });
    }

    // Order
    if (this._orderField) {
      const dir = this._orderDir === 'desc' ? -1 : 1;
      entries.sort((a, b) => {
        if (a.data[this._orderField] < b.data[this._orderField]) return -1 * dir;
        if (a.data[this._orderField] > b.data[this._orderField]) return 1 * dir;
        return 0;
      });
    }

    // Limit
    entries = entries.slice(0, this._limitN);

    const docs = entries.map(({ id, data }) => new FakeDoc(this._name, id, data));
    return new FakeQuery(docs);
  }
}

const devDb = {
  collection: (name) => new CollectionRef(name),
  settings: () => {}, // no-op
};

module.exports = { devDb };
