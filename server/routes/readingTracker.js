
const express = require('express');
const router = express.Router();

const db = require('../database/db');
const { syncReadingProgress, getToday } = require('./reading-progress');

function getOrCreateReadingCategory() {
  let category = db.prepare(`
    SELECT id
    FROM task_categories
    WHERE LOWER(name) = 'reading'
    LIMIT 1
  `).get()

  if (!category) {
    const result = db.prepare(`
      INSERT INTO task_categories (name, icon, color)
      VALUES ('Reading', 'book-open', '#FFFFFF')
    `).run()

    category = { id: result.lastInsertRowid }
  }

  const categoryId = category.id

  // Assign the category to all existing reading recurring tasks.
  db.prepare(`
    UPDATE default_tasks
    SET category_id = ?
    WHERE id IN (
      SELECT default_task_id
      FROM reading_books
      WHERE default_task_id IS NOT NULL
    )
  `).run(categoryId)

  // Assign the category to all existing daily reading tasks.
  db.prepare(`
    UPDATE daily_tasks
    SET category_id = ?
    WHERE default_task_id IN (
      SELECT default_task_id
      FROM reading_books
      WHERE default_task_id IS NOT NULL
    )
  `).run(categoryId)

  return categoryId
}

// GET all books and finished-book history
router.get('/', (req, res) => {
  try {
    const syncProgress = db.transaction(() => {
      getOrCreateReadingCategory()
      syncReadingProgress()
    })

    syncProgress();

    const books = db.prepare(`
      SELECT *
      FROM reading_books
      ORDER BY
        CASE status
          WHEN 'reading' THEN 0
          WHEN 'paused' THEN 1
          ELSE 2
        END,
        created_at ASC,
        id ASC
    `).all();

    const finishedBooks = db.prepare(`
      SELECT *
      FROM finished_books
      ORDER BY completed_at DESC, id DESC
    `).all();

    res.json({
      books,
      finished_books: finishedBooks
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST a previously read book to finished-book history
router.post('/history', (req, res) => {
  try {
    const { bookTitle, totalChapters, completedDate } = req.body;

    const validDate =
      completedDate === null ||
      completedDate === undefined ||
      completedDate === '' ||
      (
        typeof completedDate === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(completedDate) &&
        (() => {
          const date = new Date(`${completedDate}T00:00:00.000Z`);
          return !Number.isNaN(date.getTime()) &&
            date.toISOString().slice(0, 10) === completedDate;
        })()
    );

    const chaptersProvided =
      totalChapters !== null &&
      totalChapters !== undefined &&
      totalChapters !== '';

    const chapters = chaptersProvided ? Number(totalChapters) : null;

    if (
      typeof bookTitle !== 'string' ||
      !bookTitle.trim() ||
      (chaptersProvided &&
        (!Number.isInteger(chapters) || chapters < 1)) ||
      !validDate
    ) {
      return res.status(400).json({
        error: 'A book title, optional positive whole number of chapters, and valid completed date are required'
      });
    }

    const result = db.prepare(`
      INSERT INTO finished_books (
        book_title,
        total_chapters,
        completed_at
      )
      VALUES (?, ?, ?)
    `).run(
      bookTitle.trim(),
      chapters,
      completedDate ? `${completedDate} 12:00:00` : null
    );

    const finishedBook = db.prepare(`
      SELECT *
      FROM finished_books
      WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(finishedBook);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST a new book
router.post('/', (req, res) => {
  try {
    const { bookTitle, totalChapters } = req.body;
    const requestedChapter = req.body.currentChapter ?? 1;

    if (
      typeof bookTitle !== 'string' ||
      !bookTitle.trim() ||
      !Number.isInteger(totalChapters) ||
      totalChapters < 1 ||
      !Number.isInteger(requestedChapter) ||
      requestedChapter < 1 ||
      requestedChapter > totalChapters
    ) {
      return res.status(400).json({
        error: 'A book title, valid chapter count, and valid current chapter are required'
      });
    }

    const cleanBookTitle = bookTitle.trim();
    const title = `Read ${cleanBookTitle} — Chapter ${requestedChapter}`;
    const today = getToday();

    const saveBook = db.transaction(() => {
      const readingCategoryId = getOrCreateReadingCategory()
      const nextDefaultPosition = db.prepare(`
        SELECT COALESCE(MAX(position), -1) + 1 AS position
        FROM default_tasks
      `).get().position;

      const defaultTaskResult = db.prepare(`
        INSERT INTO default_tasks (
          title,
          active,
          position,
          reading_chapter,
          category_id
        )
        VALUES (?, 1, ?, ?, ?)
      `).run(title, nextDefaultPosition, requestedChapter, readingCategoryId)

      const defaultTaskId = defaultTaskResult.lastInsertRowid;

      const bookResult = db.prepare(`
        INSERT INTO reading_books (
          book_title,
          total_chapters,
          current_chapter,
          starting_chapter,
          status,
          default_task_id
        )
        VALUES (?, ?, ?, ?, 'reading', ?)
      `).run(
        cleanBookTitle,
        totalChapters,
        requestedChapter,
        requestedChapter,
        defaultTaskId
      );

      db.prepare(`
        INSERT OR IGNORE INTO daily_checklists (task_date)
        VALUES (?)
      `).run(today);

      const nextPosition = db.prepare(`
        SELECT COALESCE(MAX(position), -1) + 1 AS position
        FROM daily_tasks
        WHERE task_date = ?
      `).get(today).position;

      db.prepare(`
        INSERT INTO daily_tasks (
          title,
          task_date,
          completed,
          default_task_id,
          position,
          reading_chapter,
          category_id
        )
        VALUES (?, ?, 0, ?, ?, ?, ?)
      `).run(
        title,
        today,
        defaultTaskId,
        nextPosition,
        requestedChapter,
        readingCategoryId
      )

      return db.prepare(`
        SELECT *
        FROM reading_books
        WHERE id = ?
      `).get(bookResult.lastInsertRowid);
    });

    const book = saveBook();

    res.status(201).json(book);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE an active or paused book and its associated tasks
router.delete('/:id', (req, res) => {
  try {
    const bookId = Number(req.params.id);

    if (!Number.isInteger(bookId)) {
      return res.status(400).json({ error: 'Invalid book ID' });
    }

    const deleteBook = db.transaction(() => {
      const book = db.prepare(`
        SELECT *
        FROM reading_books
        WHERE id = ?
      `).get(bookId);

      if (!book) return false;

      if (book.default_task_id) {
        db.prepare(`
          DELETE FROM daily_tasks
          WHERE default_task_id = ?
        `).run(book.default_task_id);

        db.prepare(`
          DELETE FROM default_tasks
          WHERE id = ?
        `).run(book.default_task_id);
      }

      db.prepare(`
        DELETE FROM finished_books
        WHERE reading_book_id = ?
      `).run(bookId);

      db.prepare(`
        DELETE FROM reading_books
        WHERE id = ?
      `).run(bookId);

      return true;
    });

    if (!deleteBook()) {
      return res.status(404).json({ error: 'Book not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE a finished-book history entry
router.delete('/history/:id', (req, res) => {
  try {
    const historyId = Number(req.params.id);

    if (!Number.isInteger(historyId)) {
      return res.status(400).json({ error: 'Invalid history ID' });
    }

    const deleteHistory = db.transaction(() => {
      const finishedBook = db.prepare(`
        SELECT *
        FROM finished_books
        WHERE id = ?
      `).get(historyId);

      if (!finishedBook) return false;

      // If this entry belongs to a tracked book, remove that book
      // and its associated recurring and daily tasks as well.
      if (finishedBook.reading_book_id) {
        const book = db.prepare(`
          SELECT *
          FROM reading_books
          WHERE id = ?
        `).get(finishedBook.reading_book_id);

        if (book?.default_task_id) {
          db.prepare(`
            DELETE FROM daily_tasks
            WHERE default_task_id = ?
          `).run(book.default_task_id);

          db.prepare(`
            DELETE FROM default_tasks
            WHERE id = ?
          `).run(book.default_task_id);
        }

        db.prepare(`
          DELETE FROM reading_books
          WHERE id = ?
        `).run(finishedBook.reading_book_id);
      }

      db.prepare(`
        DELETE FROM finished_books
        WHERE id = ?
      `).run(historyId);

      return true;
    });

    if (!deleteHistory()) {
      return res.status(404).json({ error: 'Finished book not found' });
    }

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH a book's status
router.patch('/:id', (req, res) => {
  try {
    const bookId = Number(req.params.id);
    const { status } = req.body;

    if (
      !Number.isInteger(bookId) ||
      !['reading', 'paused'].includes(status)
    ) {
      return res.status(400).json({
        error: 'A valid book ID and status are required'
      });
    }

    const updateBook = db.transaction(() => {
      const book = db.prepare(`
        SELECT *
        FROM reading_books
        WHERE id = ?
      `).get(bookId);

      if (!book) return null;

      db.prepare(`
        UPDATE reading_books
        SET status = ?
        WHERE id = ?
      `).run(status, bookId);

      // Activate or deactivate this book's recurring task.
      db.prepare(`
        UPDATE default_tasks
        SET active = ?
        WHERE id = ?
      `).run(
        status === 'reading' ? 1 : 0,
        book.default_task_id
      );

      // Remove future incomplete tasks when pausing.
      // Completed tasks and today's task are preserved.
      if (status === 'paused') {
        db.prepare(`
          DELETE FROM daily_tasks
          WHERE default_task_id = ?
            AND task_date > ?
            AND completed = 0
        `).run(book.default_task_id, getToday());
      }

      // Restore missing future tasks when resuming.
      if (status === 'reading') {
        syncReadingProgress();
      }

      return db.prepare(`
        SELECT *
        FROM reading_books
        WHERE id = ?
      `).get(bookId);
    });

    const updatedBook = updateBook();

    if (!updatedBook) {
      return res.status(404).json({
        error: 'Book not found'
      });
    }

    res.json(updatedBook);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
