const db = require('../database/db');

function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function syncReadingProgress() {
  const today = getToday();

  const books = db.prepare(`
    SELECT *
    FROM reading_books
    WHERE status IN ('reading', 'completed')
  `).all();

  for (const book of books) {
    if (!book.default_task_id) continue;

    // Find chapters completed on or before today for this book only.
    const completedChapters = db.prepare(`
      SELECT DISTINCT reading_chapter
      FROM daily_tasks
      WHERE default_task_id = ?
        AND reading_chapter IS NOT NULL
        AND completed = 1
        AND task_date <= ?
      ORDER BY reading_chapter ASC
    `).all(book.default_task_id, today);

    const completedSet = new Set(
      completedChapters.map(task => task.reading_chapter)
    );

    // Find the first chapter that has not been completed.
    let currentChapter = book.starting_chapter || 1;

    while (
      currentChapter <= book.total_chapters &&
      completedSet.has(currentChapter)
    ) {
      currentChapter++;
    }

    const isCompleted = currentChapter > book.total_chapters;

    if (isCompleted) {
      // Mark the book completed and permanently hide its recurring task.
      // This also cleans up older finished tasks that were only deactivated.
      db.prepare(`
        UPDATE reading_books
        SET current_chapter = ?,
            status = 'completed'
        WHERE id = ?
      `).run(book.total_chapters, book.id);

      db.prepare(`
        UPDATE default_tasks
        SET active = 0,
            deleted = 1,
            title = ?,
            reading_chapter = NULL
        WHERE id = ?
      `).run(
        `Finished ${book.book_title}`,
        book.default_task_id
      );

      // Remove future incomplete tasks for this completed book.
      db.prepare(`
        DELETE FROM daily_tasks
        WHERE default_task_id = ?
          AND task_date > ?
          AND completed = 0
      `).run(book.default_task_id, today);

      // Create a history record with today's date only if one does not already exist.
      db.prepare(`
        INSERT INTO finished_books (
          book_title,
          total_chapters,
          completed_at,
          reading_book_id
        )
        SELECT ?, ?, ?, ?
        WHERE NOT EXISTS (
          SELECT 1
          FROM finished_books
          WHERE reading_book_id = ?
        )
      `).run(
        book.book_title,
        book.total_chapters,
        `${today} 12:00:00`,
        book.id,
        book.id
      );

    } else {
      // Keep this book active.
      db.prepare(`
        UPDATE reading_books
        SET current_chapter = ?,
            status = 'reading'
        WHERE id = ?
      `).run(currentChapter, book.id);

      db.prepare(`
        UPDATE default_tasks
        SET active = 1,
            title = ?,
            reading_chapter = ?
        WHERE id = ?
          AND deleted = 0
      `).run(
        `Read ${book.book_title} — Chapter ${currentChapter}`,
        currentChapter,
        book.default_task_id
      );

      // If a previously completed book is reopened, remove its
      // finished-history entry.
      db.prepare(`
        DELETE FROM finished_books
        WHERE reading_book_id = ?
      `).run(book.id);

      // Update future incomplete tasks for this book.
      db.prepare(`
        UPDATE daily_tasks
        SET title = ?,
            reading_chapter = ?,
            reading_advanced = 0
        WHERE default_task_id = ?
          AND task_date > ?
          AND completed = 0
      `).run(
        `Read ${book.book_title} — Chapter ${currentChapter}`,
        currentChapter,
        book.default_task_id,
        today
      );

      // Restore missing tasks in already-initialized future checklists.
      db.prepare(`
        INSERT INTO daily_tasks (
          title,
          task_date,
          completed,
          default_task_id,
          position,
          reading_chapter
        )
        SELECT
          ?,
          checklists.task_date,
          0,
          ?,
          (
            SELECT COALESCE(MAX(position), -1) + 1
            FROM daily_tasks
            WHERE task_date = checklists.task_date
          ),
          ?
        FROM daily_checklists AS checklists
        WHERE checklists.task_date > ?
          AND NOT EXISTS (
            SELECT 1
            FROM daily_tasks
            WHERE daily_tasks.task_date = checklists.task_date
              AND daily_tasks.default_task_id = ?
          )
      `).run(
        `Read ${book.book_title} — Chapter ${currentChapter}`,
        book.default_task_id,
        currentChapter,
        today,
        book.default_task_id
      );
    }

    // Refresh advancement flags for this book's completed tasks.
    db.prepare(`
      UPDATE daily_tasks
      SET reading_advanced = CASE
        WHEN completed = 1
          AND reading_chapter IS NOT NULL
          AND reading_chapter < ?
        THEN 1
        ELSE 0
      END
      WHERE default_task_id = ?
        AND task_date <= ?
    `).run(
      currentChapter,
      book.default_task_id,
      today
    );
  }
}

module.exports = { syncReadingProgress, getToday };
