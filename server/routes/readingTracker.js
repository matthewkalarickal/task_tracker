
const express = require('express');
const router = express.Router();

const db = require('../database/db');

// Get today's date in local time (YYYY-MM-DD)
function getToday() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

// GET current reading tracker and finished books
router.get('/', (req, res) => {
  try {
    const tracker = db.prepare(`
      SELECT *
      FROM reading_tracker
      WHERE id = 1
    `).get();

    const finishedBooks = db.prepare(`
      SELECT *
      FROM finished_books
      ORDER BY completed_at DESC, id DESC
    `).all();

    res.json({
      ...(tracker || {
        book_title: null,
        total_chapters: null,
        current_chapter: 1,
        status: 'needs_new_book',
        default_task_id: null
      }),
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

    // Validate the date as a real YYYY-MM-DD calendar date
    const validDate =
      typeof completedDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(completedDate) &&
      (() => {
        const date = new Date(`${completedDate}T00:00:00.000Z`);
        return !Number.isNaN(date.getTime()) &&
          date.toISOString().slice(0, 10) === completedDate;
      })();

    if (
      typeof bookTitle !== 'string' ||
      !bookTitle.trim() ||
      !Number.isInteger(totalChapters) ||
      totalChapters < 1 ||
      !validDate
    ) {
      return res.status(400).json({
        error: 'A book title, positive whole number of chapters, and valid completed date are required'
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
      totalChapters,
      `${completedDate} 12:00:00`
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

    if (
      typeof bookTitle !== 'string' ||
      !bookTitle.trim() ||
      !Number.isInteger(totalChapters) ||
      totalChapters < 1
    ) {
      return res.status(400).json({
        error: 'A book title and positive whole number of chapters are required'
      });
    }

    // Do not overwrite a book that is currently being read
    const existingTracker = db.prepare(`
      SELECT status
      FROM reading_tracker
      WHERE id = 1
    `).get();

    if (existingTracker?.status === 'reading') {
      return res.status(409).json({
        error: 'Finish your current book before adding another one'
      });
    }

    const cleanBookTitle = bookTitle.trim();
    const title = `Read ${cleanBookTitle} — Chapter 1`;
    const today = getToday();

    const saveBook = db.transaction(() => {
      // Reuse the existing reading task if one exists
      const existingTracker = db.prepare(`
        SELECT default_task_id
        FROM reading_tracker
        WHERE id = 1
      `).get();

      let defaultTaskId = existingTracker?.default_task_id;

      if (defaultTaskId) {
        db.prepare(`
          UPDATE default_tasks
          SET title = ?, active = 1
          WHERE id = ?
        `).run(title, defaultTaskId);

        const taskExists = db.prepare(`
          SELECT id
          FROM default_tasks
          WHERE id = ? AND active = 1
        `).get(defaultTaskId);

        if (!taskExists) {
          defaultTaskId = null;
        }
      }

      if (!defaultTaskId) {
        const result = db.prepare(`
          INSERT INTO default_tasks (title)
          VALUES (?)
        `).run(title);

        defaultTaskId = result.lastInsertRowid;
      }

      // Reset the reading tracker to Chapter 1
      db.prepare(`
        INSERT INTO reading_tracker (
          id,
          book_title,
          total_chapters,
          current_chapter,
          status,
          default_task_id
        )
        VALUES (1, ?, ?, 1, 'reading', ?)
        ON CONFLICT(id) DO UPDATE SET
          book_title = excluded.book_title,
          total_chapters = excluded.total_chapters,
          current_chapter = 1,
          status = 'reading',
          default_task_id = excluded.default_task_id
      `).run(cleanBookTitle, totalChapters, defaultTaskId);

      // Update today's existing incomplete reading task, if present
      const todayTasks = db.prepare(`
        SELECT id
        FROM daily_tasks
        WHERE default_task_id = ?
          AND task_date = ?
          AND completed = 0
      `).all(defaultTaskId, today);

      if (todayTasks.length > 0) {
        db.prepare(`
          UPDATE daily_tasks
          SET title = ?, reading_advanced = 0
          WHERE default_task_id = ?
            AND task_date = ?
            AND completed = 0
        `).run(title, defaultTaskId, today);
      } else {
        // Otherwise, create a new task for today.
        // This preserves any previously completed reading task.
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
            position
          )
          VALUES (?, ?, 0, ?, ?)
        `).run(title, today, defaultTaskId, nextPosition);
      }

      // Update existing future incomplete reading tasks
      db.prepare(`
        UPDATE daily_tasks
        SET title = ?, reading_advanced = 0
        WHERE default_task_id = ?
          AND task_date > ?
          AND completed = 0
      `).run(title, defaultTaskId, today);

      return db.prepare(`
        SELECT *
        FROM reading_tracker
        WHERE id = 1
      `).get();
    });

    const tracker = saveBook();

    const finishedBooks = db.prepare(`
      SELECT *
      FROM finished_books
      ORDER BY completed_at DESC, id DESC
    `).all();

    res.status(201).json({
      ...tracker,
      finished_books: finishedBooks
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
