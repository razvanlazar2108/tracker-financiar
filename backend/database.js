const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DATA_DIR = process.env.ELECTRON_APP_DATA || __dirname;
const VAULTS_DIR = path.join(DATA_DIR, 'vaults');

if (!fs.existsSync(VAULTS_DIR)) {
  fs.mkdirSync(VAULTS_DIR, { recursive: true });
}

function wrapDatabase(rawDb) {
  return {
    run: (sql, params = []) => new Promise((resolve, reject) => {
      rawDb.run(sql, params, function (err) {
        if (err) return reject(err);
        resolve({ lastInsertRowid: this.lastID, changes: this.changes });
      });
    }),
    get: (sql, params = []) => new Promise((resolve, reject) => {
      rawDb.get(sql, params, (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    }),
    all: (sql, params = []) => new Promise((resolve, reject) => {
      rawDb.all(sql, params, (err, rows) => {
        if (err) return reject(err);
        resolve(rows || []);
      });
    }),
    exec: (sql) => new Promise((resolve, reject) => {
      rawDb.exec(sql, (err) => {
        if (err) return reject(err);
        resolve();
      });
    }),
    close: () => new Promise((resolve, reject) => {
      rawDb.close((err) => {
        if (err) return reject(err);
        resolve();
      });
    })
  };
}

let authDb = null;
let activeUserDb = null;
let currentUserId = null;

// 1. Inițializare baza de date centrală de autentificare (auth.db)
async function getAuthDb() {
  if (authDb) return authDb;

  const authPath = path.join(DATA_DIR, 'auth.db');
  const rawAuth = new sqlite3.Database(authPath);
  authDb = wrapDatabase(rawAuth);

  await authDb.run(`PRAGMA journal_mode = WAL;`);

  await authDb.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);

  // Migrare silențioasă în caz că tabela users exista deja fără coloana username
  try {
    await authDb.run(`ALTER TABLE users ADD COLUMN username TEXT;`);
  } catch (e) {}

  return authDb;
}

// 2. Deschidere / Comutare pe fișierul utilizatorului logat
async function switchUserDb(userId) {
  if (activeUserDb) {
    try {
      await activeUserDb.close();
    } catch (e) {}
    activeUserDb = null;
  }

  currentUserId = userId;
  const userDbPath = path.join(VAULTS_DIR, `financiar_user_${userId}.db`);
  const rawUser = new sqlite3.Database(userDbPath);
  activeUserDb = wrapDatabase(rawUser);

  await activeUserDb.run(`PRAGMA journal_mode = WAL;`);

  await activeUserDb.exec(`
    CREATE TABLE IF NOT EXISTS proiecte (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nume TEXT UNIQUE NOT NULL,
      created_at TEXT DEFAULT (datetime('now', 'localtime')),
      updated_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS venituri (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      an INTEGER NOT NULL,
      luna INTEGER NOT NULL,
      suma REAL NOT NULL,
      tip_venit TEXT NOT NULL,
      descriere TEXT,
      timestamp INTEGER
    );

    CREATE TABLE IF NOT EXISTS cheltuieli (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      an INTEGER NOT NULL,
      luna INTEGER NOT NULL,
      suma REAL NOT NULL,
      tip_cheltuiala TEXT NOT NULL,
      descriere TEXT,
      proiect_id INTEGER,
      timestamp INTEGER,
      FOREIGN KEY (proiect_id) REFERENCES proiecte(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS history_actions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      action_type TEXT NOT NULL,
      categorie TEXT NOT NULL,
      record_id INTEGER NOT NULL,
      data_before TEXT,
      data_after TEXT,
      is_undone INTEGER DEFAULT 0,
      undone_at INTEGER DEFAULT 0,
      timestamp INTEGER NOT NULL
    );
  `);

  return activeUserDb;
}

function closeUserDb() {
  if (activeUserDb) {
    try {
      activeUserDb.close();
    } catch (e) {}
    activeUserDb = null;
  }
  currentUserId = null;
}

const dbProxy = {
  getAuthDb,
  switchUserDb,
  closeUserDb,
  getCurrentUserId: () => currentUserId,
  getUserDbPath: (userId) => path.join(VAULTS_DIR, `financiar_user_${userId || currentUserId}.db`),
  run: async (...args) => {
    if (!activeUserDb) throw new Error('Nu există niciun utilizator autentificat.');
    return activeUserDb.run(...args);
  },
  get: async (...args) => {
    if (!activeUserDb) throw new Error('Nu există niciun utilizator autentificat.');
    return activeUserDb.get(...args);
  },
  all: async (...args) => {
    if (!activeUserDb) throw new Error('Nu există niciun utilizator autentificat.');
    return activeUserDb.all(...args);
  },
  exec: async (...args) => {
    if (!activeUserDb) throw new Error('Nu există niciun utilizator autentificat.');
    return activeUserDb.exec(...args);
  }
};

module.exports = dbProxy;