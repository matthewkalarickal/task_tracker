
const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.KAIZEN_DB_PATH ||
  path.join(__dirname, 'productivity.db');

const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

// Create user-defined task categories
db.exec(`
  CREATE TABLE IF NOT EXISTS task_categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    icon TEXT NOT NULL DEFAULT 'folder',
    color TEXT NOT NULL DEFAULT '#8B5CF6',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Create the recurring task templates table
db.exec(`
  CREATE TABLE IF NOT EXISTS default_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
    position INTEGER NOT NULL DEFAULT 0,
    reading_chapter INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

// Add category assignment to recurring tasks
const defaultTaskCategoryColumn = db
  .pragma('table_info(default_tasks)')
  .some((column) => column.name === 'category_id');

if (!defaultTaskCategoryColumn) {
  db.exec(`
    ALTER TABLE default_tasks
    ADD COLUMN category_id INTEGER
    REFERENCES task_categories(id)
    ON DELETE SET NULL;
  `);
}

// Add soft-delete tracking to existing recurring tasks
const hasDeletedColumn = db
  .pragma('table_info(default_tasks)')
  .some((column) => column.name === 'deleted');

if (!hasDeletedColumn) {
  db.exec(`
    ALTER TABLE default_tasks
    ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0
    CHECK(deleted IN (0, 1));
  `);
}

// Create the daily tasks table
db.exec(`
  CREATE TABLE IF NOT EXISTS daily_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    task_date TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0 CHECK(completed IN (0, 1)),
    default_task_id INTEGER,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reading_chapter INTEGER,

    FOREIGN KEY (default_task_id)
      REFERENCES default_tasks(id)
      ON DELETE SET NULL
  );
`);

// Add category assignment to daily tasks
const dailyTaskCategoryColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'category_id');

if (!dailyTaskCategoryColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN category_id INTEGER
    REFERENCES task_categories(id)
    ON DELETE SET NULL;
  `);
}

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

// Add reading chapter tracking to default tasks
const defaultTaskColumns = db.pragma('table_info(default_tasks)')
const hasDefaultReadingChapter = defaultTaskColumns.some(
  (column) => column.name === 'reading_chapter'
)

if (!hasDefaultReadingChapter) {
  db.exec(`
    ALTER TABLE default_tasks
    ADD COLUMN reading_chapter INTEGER;
  `)
}

// Add reading chapter tracking to daily tasks
const hasDailyReadingChapter = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'reading_chapter')

if (!hasDailyReadingChapter) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN reading_chapter INTEGER;
  `)
}

// Add optional scheduling date to daily tasks
const hasScheduledDateColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'scheduled_date')

if (!hasScheduledDateColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN scheduled_date TEXT;
  `)
}

// Add optional scheduling time to daily tasks
const hasScheduledTimeColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'scheduled_time')

if (!hasScheduledTimeColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN scheduled_time TEXT;
  `)
}

// Add optional deadline date to daily tasks
const hasDeadlineDateColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'deadline_date')

if (!hasDeadlineDateColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN deadline_date TEXT;
  `)
}

// Add optional deadline time to daily tasks
const hasDeadlineTimeColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'deadline_time')

if (!hasDeadlineTimeColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN deadline_time TEXT;
  `)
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
    total_chapters INTEGER,
    completed_at TEXT,
    reading_book_id INTEGER
  );
`);

// Add reading_book_id to existing databases
const finishedBookColumns = db.pragma('table_info(finished_books)');
const hasReadingBookId = finishedBookColumns.some(
  column => column.name === 'reading_book_id'
);

if (!hasReadingBookId) {
  db.exec(`
    ALTER TABLE finished_books
    ADD COLUMN reading_book_id INTEGER;
  `);
}

// Allow chapter counts and completion dates to be optional
// for manually added finished books.
const finishedBookTableInfo = db.pragma('table_info(finished_books)');

const completedAtColumn = finishedBookTableInfo.find(
  column => column.name === 'completed_at'
);

const totalChaptersColumn = finishedBookTableInfo.find(
  column => column.name === 'total_chapters'
);

if (
  completedAtColumn?.notnull === 1 ||
  totalChaptersColumn?.notnull === 1
) {
  db.exec(`
    BEGIN TRANSACTION;

    CREATE TABLE finished_books_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      book_title TEXT NOT NULL,
      total_chapters INTEGER,
      completed_at TEXT,
      reading_book_id INTEGER
    );

    INSERT INTO finished_books_new (
      id,
      book_title,
      total_chapters,
      completed_at,
      reading_book_id
    )
    SELECT
      id,
      book_title,
      total_chapters,
      completed_at,
      reading_book_id
    FROM finished_books;

    DROP TABLE finished_books;

    ALTER TABLE finished_books_new RENAME TO finished_books;

    COMMIT;
  `);
}

// Create the multi-book reading tracker table
db.exec(`
  CREATE TABLE IF NOT EXISTS reading_books (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    book_title TEXT NOT NULL,
    total_chapters INTEGER NOT NULL CHECK(total_chapters > 0),
    current_chapter INTEGER NOT NULL DEFAULT 1,
    status TEXT NOT NULL DEFAULT 'reading'
      CHECK(status IN ('reading', 'completed', 'paused')),
    default_task_id INTEGER UNIQUE,

    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (default_task_id)
      REFERENCES default_tasks(id)
      ON DELETE SET NULL
  );
`);

// Add starting chapter to support books already in progress.
const readingBookColumns = db.pragma('table_info(reading_books)');
const hasStartingChapter = readingBookColumns.some(
  (column) => column.name === 'starting_chapter'
);

if (!hasStartingChapter) {
  db.exec(`
    ALTER TABLE reading_books
    ADD COLUMN starting_chapter INTEGER NOT NULL DEFAULT 1;
  `);
}

// Migrate the existing single-book tracker into the new table.
// Existing book progress and its recurring task ID are preserved.
const migrateReadingBook = db.transaction(() => {
  const oldTracker = db.prepare(`
    SELECT *
    FROM reading_tracker
    WHERE id = 1
      AND book_title IS NOT NULL
      AND total_chapters IS NOT NULL
      AND default_task_id IS NOT NULL
  `).get();

  if (!oldTracker) return;

  const existingBook = db.prepare(`
    SELECT id
    FROM reading_books
    WHERE (
      default_task_id = ?
      OR (
        default_task_id IS NULL
        AND ? IS NULL
        AND book_title = ?
      )
    )
  `).get(
    oldTracker.default_task_id,
    oldTracker.default_task_id,
    oldTracker.book_title
  );

  if (existingBook) return;

  const isCompleted =
    oldTracker.status === 'needs_new_book' ||
    oldTracker.current_chapter > oldTracker.total_chapters;

    const result = db.prepare(`
    INSERT INTO reading_books (
      book_title,
      total_chapters,
      current_chapter,
      status,
      default_task_id
    )
    VALUES (?, ?, ?, ?, ?)
  `).run(
    oldTracker.book_title,
    oldTracker.total_chapters,
    Math.min(oldTracker.current_chapter, oldTracker.total_chapters),
    isCompleted ? 'completed' : 'reading',
    oldTracker.default_task_id
  );

  // Associate any existing legacy finished-book record with
  // the newly migrated book instead of creating a duplicate.
  if (isCompleted) {
    db.prepare(`
      UPDATE finished_books
      SET reading_book_id = ?
      WHERE id = (
        SELECT id
        FROM finished_books
        WHERE reading_book_id IS NULL
          AND book_title = ?
          AND total_chapters = ?
        ORDER BY completed_at DESC, id DESC
        LIMIT 1
      )
    `).run(
      result.lastInsertRowid,
      oldTracker.book_title,
      oldTracker.total_chapters
    );
  }
});

migrateReadingBook();


// Create the Apple Calendar events table
db.exec(`
  CREATE TABLE IF NOT EXISTS apple_calendar_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_identifier TEXT NOT NULL,
    title TEXT NOT NULL,
    start_date TEXT NOT NULL,
    end_date TEXT NOT NULL,
    is_all_day INTEGER NOT NULL DEFAULT 0
      CHECK(is_all_day IN (0, 1)),
    calendar_title TEXT,
    location TEXT,
    notes TEXT,
    last_synced_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    UNIQUE(event_identifier, start_date)
  );
`);

// Store available Apple Calendar sources
db.exec(`
  CREATE TABLE IF NOT EXISTS apple_calendar_sources (
    calendar_identifier TEXT PRIMARY KEY,
    calendar_title TEXT NOT NULL,
    calendar_source TEXT NOT NULL DEFAULT '',
    calendar_source_type INTEGER,
    last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_selected INTEGER NOT NULL DEFAULT 1
  );
`);

// Migrate existing Apple Calendar source tables.
const appleCalendarSourceColumns = db
  .pragma('table_info(apple_calendar_sources)');

if (!appleCalendarSourceColumns.some(
  column => column.name === 'calendar_source'
)) {
  db.exec(`
    ALTER TABLE apple_calendar_sources
    ADD COLUMN calendar_source TEXT NOT NULL DEFAULT ''
  `);
}

if (!appleCalendarSourceColumns.some(
  column => column.name === 'calendar_source_type'
)) {
  db.exec(`
    ALTER TABLE apple_calendar_sources
    ADD COLUMN calendar_source_type INTEGER
  `);
}

if (!appleCalendarSourceColumns.some(
  column => column.name === 'is_selected'
)) {
  db.exec(`
    ALTER TABLE apple_calendar_sources
    ADD COLUMN is_selected INTEGER NOT NULL DEFAULT 1
  `);
}

// Add calendar identifiers to existing Apple Calendar events.
const appleCalendarEventColumns = db.prepare(`
  PRAGMA table_info(apple_calendar_events)
`).all();

if (!appleCalendarEventColumns.some(column => column.name === 'calendar_identifier')) {
  db.exec(`
    ALTER TABLE apple_calendar_events
    ADD COLUMN calendar_identifier TEXT
  `);
}

// Track Kaizen completion status for imported Apple Calendar events
db.exec(`
  CREATE TABLE IF NOT EXISTS apple_calendar_event_completions (
    event_id INTEGER PRIMARY KEY,
    completed INTEGER NOT NULL DEFAULT 0
      CHECK(completed IN (0, 1)),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (event_id)
      REFERENCES apple_calendar_events(id)
      ON DELETE CASCADE
  );
`);

// Add optional Apple Calendar placement anchor to daily tasks
const hasCalendarAnchorColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'calendar_anchor_id');

if (!hasCalendarAnchorColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN calendar_anchor_id INTEGER
    REFERENCES apple_calendar_events(id)
    ON DELETE SET NULL;
  `);
}

// Add Apple Calendar anchor placement direction
const hasCalendarAnchorSideColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'calendar_anchor_side');

if (!hasCalendarAnchorSideColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN calendar_anchor_side TEXT
    CHECK (
      calendar_anchor_side IS NULL OR
      calendar_anchor_side IN ('before', 'after')
    );
  `);
}


// Add optional timed Kaizen task placement anchor
const hasTaskAnchorColumn = db
  .pragma('table_info(daily_tasks)')
  .some((column) => column.name === 'task_anchor_id');

if (!hasTaskAnchorColumn) {
  db.exec(`
    ALTER TABLE daily_tasks
    ADD COLUMN task_anchor_id INTEGER
    REFERENCES daily_tasks(id)
    ON DELETE SET NULL;
  `);
}


// Index events by their start date for calendar queries
db.exec(`
  CREATE INDEX IF NOT EXISTS idx_apple_calendar_events_start_date
  ON apple_calendar_events(start_date);
`);


// Persistent reading goals used by the History analytics.
db.exec(`
  CREATE TABLE IF NOT EXISTS reading_goals (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    daily_chapter_target INTEGER NOT NULL DEFAULT 1
      CHECK (daily_chapter_target BETWEEN 1 AND 50),
    weekly_reading_days_target INTEGER NOT NULL DEFAULT 5
      CHECK (weekly_reading_days_target BETWEEN 1 AND 7),
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  INSERT OR IGNORE INTO reading_goals (
    id,
    daily_chapter_target,
    weekly_reading_days_target
  )
  VALUES (1, 1, 5);
`);

console.log('Connected to SQLite database!');
console.log('Default tasks table initialized.');

module.exports = db;
