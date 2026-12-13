const path = require('path');
const fs = require('fs');
const { dataDir } = require('./storageConfig');

let BetterSqlite3 = null;
if (process.env.USE_JSON_DB !== 'true') {
  try {
    BetterSqlite3 = require('better-sqlite3');
  } catch {
    BetterSqlite3 = null;
  }
}

if (BetterSqlite3) {
  const dbPath = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(dataDir, 'autovault.db');
  const dbParent = path.dirname(dbPath);
  if (!fs.existsSync(dbParent)) fs.mkdirSync(dbParent, { recursive: true });
  const db = new BetterSqlite3(dbPath);

  // Enable WAL mode for high performance concurrent reads and writes
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS cars (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS showrooms (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS services (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_bookings (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS trade_requests (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      data TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
  `);

  const statements = {
    getAllCars: db.prepare('SELECT data FROM cars ORDER BY rowid ASC'),
    getCarById: db.prepare('SELECT data FROM cars WHERE id = ?'),
    upsertCar: db.prepare(`
      INSERT INTO cars (id, data, updatedAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
    `),
    deleteCar: db.prepare('DELETE FROM cars WHERE id = ?'),

    getAllShowrooms: db.prepare('SELECT data FROM showrooms ORDER BY rowid ASC'),
    upsertShowroom: db.prepare(`
      INSERT INTO showrooms (id, data, updatedAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
    `),
    deleteShowroom: db.prepare('DELETE FROM showrooms WHERE id = ?'),

    getAllServices: db.prepare('SELECT data FROM services ORDER BY rowid ASC'),
    upsertService: db.prepare(`
      INSERT INTO services (id, data, updatedAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
    `),
    deleteService: db.prepare('DELETE FROM services WHERE id = ?'),

    getAllInquiries: db.prepare('SELECT data FROM inquiries ORDER BY rowid DESC'),
    upsertInquiry: db.prepare(`
      INSERT INTO inquiries (id, data, createdAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `),
    deleteInquiry: db.prepare('DELETE FROM inquiries WHERE id = ?'),

    getAllServiceBookings: db.prepare('SELECT data FROM service_bookings ORDER BY rowid DESC'),
    upsertServiceBooking: db.prepare(`
      INSERT INTO service_bookings (id, data, createdAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `),
    deleteServiceBooking: db.prepare('DELETE FROM service_bookings WHERE id = ?'),

    getAllTradeRequests: db.prepare('SELECT data FROM trade_requests ORDER BY rowid DESC'),
    upsertTradeRequest: db.prepare(`
      INSERT INTO trade_requests (id, data, createdAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `),
    deleteTradeRequest: db.prepare('DELETE FROM trade_requests WHERE id = ?'),
    clearTradeRequests: db.prepare('DELETE FROM trade_requests'),

    getAllChatMessages: db.prepare('SELECT data FROM chat_messages ORDER BY rowid ASC'),
    upsertChatMessage: db.prepare(`
      INSERT INTO chat_messages (id, data, createdAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data
    `),
    clearChatMessages: db.prepare('DELETE FROM chat_messages'),

    getAllCustomers: db.prepare('SELECT data FROM customers ORDER BY rowid DESC'),
    getCustomerById: db.prepare('SELECT data FROM customers WHERE id = ?'),
    upsertCustomer: db.prepare(`
      INSERT INTO customers (id, data, updatedAt)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
    `),
    deleteCustomer: db.prepare('DELETE FROM customers WHERE id = ?'),

    getSetting: db.prepare('SELECT value FROM system_settings WHERE key = ?'),
    setSetting: db.prepare(`
      INSERT INTO system_settings (key, value, updatedAt)
      VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt
    `)
  };

  module.exports = {
    db,

    getCars: () => statements.getAllCars.all().map(r => JSON.parse(r.data)),
    saveCar: (car) => {
      statements.upsertCar.run(car.id, JSON.stringify(car), new Date().toISOString());
    },
    deleteCar: (id) => {
      statements.deleteCar.run(id);
    },
    saveAllCars: (carsList) => {
      const insertMany = db.transaction((items) => {
        for (const car of items) {
          statements.upsertCar.run(car.id, JSON.stringify(car), new Date().toISOString());
        }
      });
      insertMany(carsList);
    },

    getShowrooms: () => statements.getAllShowrooms.all().map(r => JSON.parse(r.data)),
    saveShowroom: (s) => {
      statements.upsertShowroom.run(s.id, JSON.stringify(s), new Date().toISOString());
    },
    deleteShowroom: (id) => {
      statements.deleteShowroom.run(id);
    },
    saveAllShowrooms: (showroomsList) => {
      const insertMany = db.transaction((items) => {
        for (const s of items) {
          statements.upsertShowroom.run(s.id, JSON.stringify(s), new Date().toISOString());
        }
      });
      insertMany(showroomsList);
    },

    getServices: () => statements.getAllServices.all().map(r => JSON.parse(r.data)),
    saveService: (s) => {
      statements.upsertService.run(s.id, JSON.stringify(s), new Date().toISOString());
    },
    deleteService: (id) => {
      statements.deleteService.run(id);
    },
    saveAllServices: (servicesList) => {
      const insertMany = db.transaction((items) => {
        for (const s of items) {
          statements.upsertService.run(s.id, JSON.stringify(s), new Date().toISOString());
        }
      });
      insertMany(servicesList);
    },

    getInquiries: () => statements.getAllInquiries.all().map(r => JSON.parse(r.data)),
    saveInquiry: (inq) => {
      statements.upsertInquiry.run(inq.id, JSON.stringify(inq), inq.createdAt || new Date().toISOString());
    },
    deleteInquiry: (id) => {
      statements.deleteInquiry.run(id);
    },

    getServiceBookings: () => statements.getAllServiceBookings.all().map(r => JSON.parse(r.data)),
    saveServiceBooking: (b) => {
      statements.upsertServiceBooking.run(b.id, JSON.stringify(b), b.createdAt || new Date().toISOString());
    },
    deleteServiceBooking: (id) => {
      statements.deleteServiceBooking.run(id);
    },

    getTradeRequests: () => statements.getAllTradeRequests.all().map(r => JSON.parse(r.data)),
    saveTradeRequest: (t) => {
      statements.upsertTradeRequest.run(t.id, JSON.stringify(t), t.createdAt || new Date().toISOString());
    },
    deleteTradeRequest: (id) => {
      statements.deleteTradeRequest.run(id);
    },
    saveAllTradeRequests: (list) => {
      statements.clearTradeRequests.run();
      for (const t of list) statements.upsertTradeRequest.run(t.id, JSON.stringify(t), t.createdAt || new Date().toISOString());
    },

    getChatMessages: () => statements.getAllChatMessages.all().map(r => JSON.parse(r.data)),
    saveChatMessage: (m) => {
      statements.upsertChatMessage.run(m.id, JSON.stringify(m), m.createdAt || new Date().toISOString());
    },
    clearChatMessages: () => {
      statements.clearChatMessages.run();
    },

    getCustomers: () => statements.getAllCustomers.all().map(r => JSON.parse(r.data)),
    getCustomer: (id) => {
      const row = statements.getCustomerById.get(id);
      return row ? JSON.parse(row.data) : null;
    },
    saveCustomer: (c) => {
      statements.upsertCustomer.run(c.id, JSON.stringify(c), new Date().toISOString());
    },
    deleteCustomer: (id) => {
      statements.deleteCustomer.run(id);
    },
    saveAllCustomers: (list) => {
      const insertMany = db.transaction((items) => {
        for (const c of items) {
          statements.upsertCustomer.run(c.id, JSON.stringify(c), new Date().toISOString());
        }
      });
      insertMany(list);
    },

    getSetting: (key, defaultValue = null) => {
      const row = statements.getSetting.get(key);
      if (!row) return defaultValue;
      try {
        return JSON.parse(row.value);
      } catch {
        return defaultValue;
      }
    },
    setSetting: (key, value) => {
      statements.setSetting.run(key, JSON.stringify(value), new Date().toISOString());
    },
    checkpoint: () => {
      try {
        db.pragma('wal_checkpoint(TRUNCATE)');
      } catch {}
    }
  };

  const flushWal = () => {
    try {
      db.pragma('wal_checkpoint(TRUNCATE)');
    } catch {}
  };
  process.on('exit', flushWal);
} else {
  // Pure-JavaScript JSON Store Fallback (for cPanel / environments without native C++ build tools)
  const storePath = process.env.DB_STORE_PATH ? path.resolve(process.env.DB_STORE_PATH) : path.join(dataDir, 'db_store.json');
  const storeParent = path.dirname(storePath);
  if (!fs.existsSync(storeParent)) fs.mkdirSync(storeParent, { recursive: true });
  const defaultStore = {
    cars: [],
    showrooms: [],
    services: [],
    inquiries: [],
    service_bookings: [],
    trade_requests: [],
    chat_messages: [],
    customers: [],
    system_settings: {}
  };

  let store = { ...defaultStore };
  let lastStoreMtimeMs = 0;
  const syncStoreFromDisk = () => {
    try {
      if (!fs.existsSync(storePath)) return;
      const stat = fs.statSync(storePath);
      if (stat.mtimeMs !== lastStoreMtimeMs) {
        const parsed = JSON.parse(fs.readFileSync(storePath, 'utf8'));
        store = { ...defaultStore, ...parsed };
        lastStoreMtimeMs = stat.mtimeMs;
      }
    } catch (err) {
      console.warn('[DB Store] Failed to read db_store.json:', err.message);
    }
  };
  syncStoreFromDisk();

  const clone = (val) => JSON.parse(JSON.stringify(val));
  const persistStore = () => {
    try {
      const tmpPath = `${storePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2));
      fs.renameSync(tmpPath, storePath);
      lastStoreMtimeMs = fs.statSync(storePath).mtimeMs;
    } catch (err) {
      console.error('[DB Store] Failed to persist db_store.json:', err.message);
    }
  };

  const upsertItem = (collectionName, item, prependOnInsert = false) => {
    syncStoreFromDisk();
    const arr = store[collectionName];
    const idx = arr.findIndex(x => x.id === item.id);
    const copy = clone(item);
    if (idx !== -1) {
      arr[idx] = copy;
    } else if (prependOnInsert) {
      arr.unshift(copy);
    } else {
      arr.push(copy);
    }
    persistStore();
  };

  const deleteItem = (collectionName, id) => {
    syncStoreFromDisk();
    store[collectionName] = store[collectionName].filter(x => x.id !== id);
    persistStore();
  };

  console.log(`[DB] Running in pure-JS JSON Store mode (${storePath})`);

  module.exports = {
    db: null,

    getCars: () => { syncStoreFromDisk(); return clone(store.cars); },
    saveCar: (car) => upsertItem('cars', car, false),
    deleteCar: (id) => deleteItem('cars', id),
    saveAllCars: (carsList) => {
      syncStoreFromDisk();
      store.cars = clone(carsList);
      persistStore();
    },

    getShowrooms: () => { syncStoreFromDisk(); return clone(store.showrooms); },
    saveShowroom: (s) => upsertItem('showrooms', s, false),
    deleteShowroom: (id) => deleteItem('showrooms', id),
    saveAllShowrooms: (showroomsList) => {
      syncStoreFromDisk();
      store.showrooms = clone(showroomsList);
      persistStore();
    },

    getServices: () => { syncStoreFromDisk(); return clone(store.services); },
    saveService: (s) => upsertItem('services', s, false),
    deleteService: (id) => deleteItem('services', id),
    saveAllServices: (servicesList) => {
      syncStoreFromDisk();
      store.services = clone(servicesList);
      persistStore();
    },

    getInquiries: () => { syncStoreFromDisk(); return clone(store.inquiries); },
    saveInquiry: (inq) => upsertItem('inquiries', inq, true),
    deleteInquiry: (id) => deleteItem('inquiries', id),

    getServiceBookings: () => { syncStoreFromDisk(); return clone(store.service_bookings); },
    saveServiceBooking: (b) => upsertItem('service_bookings', b, true),
    deleteServiceBooking: (id) => deleteItem('service_bookings', id),

    getTradeRequests: () => { syncStoreFromDisk(); return clone(store.trade_requests); },
    saveTradeRequest: (t) => upsertItem('trade_requests', t, true),
    deleteTradeRequest: (id) => deleteItem('trade_requests', id),
    saveAllTradeRequests: (list) => {
      syncStoreFromDisk();
      store.trade_requests = clone(list);
      persistStore();
    },

    getChatMessages: () => { syncStoreFromDisk(); return clone(store.chat_messages); },
    saveChatMessage: (m) => upsertItem('chat_messages', m, false),
    clearChatMessages: () => {
      syncStoreFromDisk();
      store.chat_messages = [];
      persistStore();
    },

    getCustomers: () => { syncStoreFromDisk(); return clone(store.customers); },
    getCustomer: (id) => {
      syncStoreFromDisk();
      const found = store.customers.find(c => c.id === id);
      return found ? clone(found) : null;
    },
    saveCustomer: (c) => upsertItem('customers', c, true),
    deleteCustomer: (id) => deleteItem('customers', id),
    saveAllCustomers: (list) => {
      syncStoreFromDisk();
      for (const c of list) upsertItem('customers', c, true);
    },

    getSetting: (key, defaultValue = null) => {
      syncStoreFromDisk();
      if (Object.prototype.hasOwnProperty.call(store.system_settings, key)) {
        return clone(store.system_settings[key]);
      }
      return defaultValue;
    },
    setSetting: (key, value) => {
      syncStoreFromDisk();
      store.system_settings[key] = clone(value);
      persistStore();
    },
    checkpoint: () => {}
  };
}
