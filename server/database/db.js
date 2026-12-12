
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

// Create the daily tasks table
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

// Add position column to existing databases if it does not exist
const dailyTaskColumns = db.pragma('table_info(daily_tasks)');
const hasPositionColumn = dailyTaskColumns.some(
  (column) => column.name === 'position'
);

if (!hasPositionColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN position INTEGER NOT NULL DEFAULT 0;
  `);

  // Preserve the existing order for each date
  const dates = db.prepare(`
    SELECT DISTINCT task_date
    FROM daily_tasks
  `).all();

  const updatePosition = db.prepare(`
    UPDATE daily_tasks
    SET position = ?
    WHERE id = ?
  `);

  const initializePositions = db.transaction(() => {
    for (const { task_date } of dates) {
      const tasks = db.prepare(`
        SELECT id
        FROM daily_tasks
        WHERE task_date = ?
        ORDER BY id ASC
      `).all(task_date);

      tasks.forEach((task, index) => {
        updatePosition.run(index, task.id);
      });
    }
  });

  initializePositions();
}

// Add reading advancement tracking to daily tasks
const hasReadingAdvancedColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'reading_advanced');

if (!hasReadingAdvancedColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN reading_advanced INTEGER NOT NULL DEFAULT 0
    CHECK(reading_advanced IN (0, 1));
  `);
}

// Create the daily checklist tracking table
db.exec(`
  CREATE TABLE IF NOT EXISTS daily_checklists (
    task_date TEXT PRIMARY KEY,
    initialized_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Create the reading tracker table
db.exec(`
  CREATE TABLE IF NOT EXISTS reading_tracker (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    book_title TEXT,
    total_chapters INTEGER,
    current_chapter INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'needs_new_book'
      CHECK(status IN ('reading', 'needs_new_book')),
    default_task_id INTEGER,

    FOREIGN KEY (default_task_id)
      REFERENCES default_tasks(id)
      ON DELETE SET NULL
  );
`);

// Create the finished books history table
db.exec(`
  CREATE TABLE IF NOT EXISTS finished_books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_title TEXT NOT NULL,
    total_chapters INTEGER NOT NULL,
    completed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log('Connected to SQLite database!');
console.log('Default tasks table initialized.');

module.exports = db;
