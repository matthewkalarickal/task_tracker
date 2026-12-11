
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'productivity.db');

const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

// Create the recurring task templates table
db.exec(`
  CREATE TABLE IF NOT EXISTS default_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
    position INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS daily_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    task_date TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
    default_task_id INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (default_task_id)
      REFERENCES default_tasks(id)
      ON DELETE SET NULL
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS daily_checklists (
    task_date TEXT PRIMARY KEY,
    initialized_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('Connected to SQLite database!');
console.log('Default tasks table initialized.');

module.exports = db;
