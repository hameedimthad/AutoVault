const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'autovault.db');
const db = new Database(dbPath);

// Enable WAL mode for high performance concurrent reads and writes
db.pragma('journal_mode = WAL');

// 1. Create Tables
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

// Prepared Statements for high performance
const statements = {
  // Cars
  getAllCars: db.prepare('SELECT data FROM cars ORDER BY rowid ASC'),
  getCarById: db.prepare('SELECT data FROM cars WHERE id = ?'),
  upsertCar: db.prepare(`
    INSERT INTO cars (id, data, updatedAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
  `),
  deleteCar: db.prepare('DELETE FROM cars WHERE id = ?'),

  // Showrooms
  getAllShowrooms: db.prepare('SELECT data FROM showrooms ORDER BY rowid ASC'),
  upsertShowroom: db.prepare(`
    INSERT INTO showrooms (id, data, updatedAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
  `),

  // Services
  getAllServices: db.prepare('SELECT data FROM services ORDER BY rowid ASC'),
  upsertService: db.prepare(`
    INSERT INTO services (id, data, updatedAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
  `),

  // Inquiries
  getAllInquiries: db.prepare('SELECT data FROM inquiries ORDER BY rowid DESC'),
  upsertInquiry: db.prepare(`
    INSERT INTO inquiries (id, data, createdAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data
  `),
  deleteInquiry: db.prepare('DELETE FROM inquiries WHERE id = ?'),

  // Service Bookings
  getAllServiceBookings: db.prepare('SELECT data FROM service_bookings ORDER BY rowid DESC'),
  upsertServiceBooking: db.prepare(`
    INSERT INTO service_bookings (id, data, createdAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data
  `),
  deleteServiceBooking: db.prepare('DELETE FROM service_bookings WHERE id = ?'),

  // Trade Requests
  getAllTradeRequests: db.prepare('SELECT data FROM trade_requests ORDER BY rowid DESC'),
  upsertTradeRequest: db.prepare(`
    INSERT INTO trade_requests (id, data, createdAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data
  `),
  deleteTradeRequest: db.prepare('DELETE FROM trade_requests WHERE id = ?'),
  clearTradeRequests: db.prepare('DELETE FROM trade_requests'),

  // Chat Messages
  getAllChatMessages: db.prepare('SELECT data FROM chat_messages ORDER BY rowid ASC'),
  upsertChatMessage: db.prepare(`
    INSERT INTO chat_messages (id, data, createdAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data
  `),
  clearChatMessages: db.prepare('DELETE FROM chat_messages'),

  // Customers
  getAllCustomers: db.prepare('SELECT data FROM customers ORDER BY rowid DESC'),
  getCustomerById: db.prepare('SELECT data FROM customers WHERE id = ?'),
  upsertCustomer: db.prepare(`
    INSERT INTO customers (id, data, updatedAt)
    VALUES (?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET data = excluded.data, updatedAt = excluded.updatedAt
  `),
  deleteCustomer: db.prepare('DELETE FROM customers WHERE id = ?'),

  // Settings
  getSetting: db.prepare('SELECT value FROM system_settings WHERE key = ?'),
  setSetting: db.prepare(`
    INSERT INTO system_settings (key, value, updatedAt)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updatedAt = excluded.updatedAt
  `)
};

module.exports = {
  db,

  // Cars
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

  // Showrooms
  getShowrooms: () => statements.getAllShowrooms.all().map(r => JSON.parse(r.data)),
  saveShowroom: (s) => {
    statements.upsertShowroom.run(s.id, JSON.stringify(s), new Date().toISOString());
  },
  saveAllShowrooms: (showroomsList) => {
    const insertMany = db.transaction((items) => {
      for (const s of items) {
        statements.upsertShowroom.run(s.id, JSON.stringify(s), new Date().toISOString());
      }
    });
    insertMany(showroomsList);
  },

  // Services
  getServices: () => statements.getAllServices.all().map(r => JSON.parse(r.data)),
  saveService: (s) => {
    statements.upsertService.run(s.id, JSON.stringify(s), new Date().toISOString());
  },
  saveAllServices: (servicesList) => {
    const insertMany = db.transaction((items) => {
      for (const s of items) {
        statements.upsertService.run(s.id, JSON.stringify(s), new Date().toISOString());
      }
    });
    insertMany(servicesList);
  },

  // Inquiries
  getInquiries: () => statements.getAllInquiries.all().map(r => JSON.parse(r.data)),
  saveInquiry: (inq) => {
    statements.upsertInquiry.run(inq.id, JSON.stringify(inq), inq.createdAt || new Date().toISOString());
  },
  deleteInquiry: (id) => {
    statements.deleteInquiry.run(id);
  },

  // Service Bookings
  getServiceBookings: () => statements.getAllServiceBookings.all().map(r => JSON.parse(r.data)),
  saveServiceBooking: (b) => {
    statements.upsertServiceBooking.run(b.id, JSON.stringify(b), b.createdAt || new Date().toISOString());
  },
  deleteServiceBooking: (id) => {
    statements.deleteServiceBooking.run(id);
  },

  // Trade Requests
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

  // Chat Messages
  getChatMessages: () => statements.getAllChatMessages.all().map(r => JSON.parse(r.data)),
  saveChatMessage: (m) => {
    statements.upsertChatMessage.run(m.id, JSON.stringify(m), m.createdAt || new Date().toISOString());
  },
  clearChatMessages: () => {
    statements.clearChatMessages.run();
  },

  // Customers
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

  // Settings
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
  }
};
