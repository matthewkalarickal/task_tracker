
const express = require('express');
const router = express.Router();

const db = require('../database/db');

const { syncReadingProgress, getToday } = require('./reading-progress');


// GET checklist for a specific date
router.get('/', (req, res) => {
  try {
    const date = req.query.date;

    if (!date) {
      return res.status(400).json({
        error: 'Date is required'
      });
    }

    // Get today's date using the server's local timezone
    const now = new Date();
    const today = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0')
    ].join('-');

    // Check whether checklist has already been initialized
    const checklist = db.prepare(`
      SELECT * FROM daily_checklists
      WHERE task_date = ?
    `).get(date);

    // Initialize checklist if it does not exist
    if (!checklist) {
      const initialize = db.transaction(() => {
        db.prepare(`
          INSERT INTO daily_checklists (task_date)
          VALUES (?)
        `).run(date);

        db.prepare(`
            INSERT INTO daily_tasks (
              title,
              task_date,
              default_task_id,
              position,
              reading_chapter,
              category_id
            )
            SELECT
              title,
              ?,
              id,
              ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) - 1,
              reading_chapter,
              category_id
            FROM default_tasks
            WHERE active = 1
              AND deleted = 0
            `).run(date);
      });


      initialize();
    }

    // Add any missing recurring tasks to today and future checklists
    // Existing tasks and completion statuses are preserved.
    if (date > today) {
      const syncRecurringTasks = db.prepare(`  
        INSERT INTO daily_tasks (
          title,
          task_date,
          default_task_id,
          position,
          reading_chapter,
          category_id
        )
        SELECT
          default_tasks.title,
          ?,
          default_tasks.id,
        (
          SELECT COALESCE(MAX(position), -1)
          FROM daily_tasks
          WHERE task_date = ?
        ) + ROW_NUMBER() OVER (
          ORDER BY default_tasks.position ASC, default_tasks.id ASC
        ) - 1,
          default_tasks.reading_chapter,
          default_tasks.category_id
        FROM default_tasks
        WHERE default_tasks.active = 1
          AND default_tasks.deleted = 0
          AND NOT EXISTS (
            SELECT 1
            FROM daily_tasks
            WHERE daily_tasks.task_date = ?
              AND daily_tasks.default_task_id = default_tasks.id
          )
        `);

        syncRecurringTasks.run(date, date, date);
    }

    // Retrieve all tasks for the date
    const tasks = db.prepare(`
      SELECT *
      FROM daily_tasks
      WHERE task_date = ?
      ORDER BY position ASC, id ASC
    `).all(date);

    res.json(tasks);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// POST a new task to a specific day's checklist
router.post('/', (req, res) => {
  try {
    const { title, date, category_id } = req.body;

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return res.status(400).json({
        error: 'A valid task title and date are required'
      });
    }

    if (category_id !== undefined && category_id !== null) {
      if (!Number.isInteger(category_id)) {
        return res.status(400).json({
          error: 'A valid category is required'
        });
      }

      const category = db.prepare(`
        SELECT id
        FROM task_categories
        WHERE id = ?
      `).get(category_id);

      if (!category) {
        return res.status(400).json({
          error: 'Category not found'
        });
      }
    }

    const addTask = db.transaction(() => {
      // Ensure the day's checklist exists.
      db.prepare(`
        INSERT OR IGNORE INTO daily_checklists (task_date)
        VALUES (?)
      `).run(date);

      // Place the new task at the end of the checklist.
      const nextPosition = db.prepare(`
        SELECT COALESCE(MAX(position), -1) + 1 AS position
        FROM daily_tasks
        WHERE task_date = ?
      `).get(date).position;

      const result = db.prepare(`
        INSERT INTO daily_tasks (
          title,
          task_date,
          completed,
          position,
          category_id
        )
        VALUES (?, ?, 0, ?, ?)
      `).run(
        title.trim(),
        date,
        nextPosition,
        category_id ?? null
      );

      return db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE id = ?
      `).get(result.lastInsertRowid);
    });

    const task = addTask();

    res.status(201).json(task);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// GET task summaries for a calendar date range
router.get('/calendar', (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        error: 'Start and end dates are required'
      });
    }

    const tasks = db.prepare(`
      SELECT
        task_date,
        COUNT(*) AS total_tasks,
        SUM(completed) AS completed_tasks
      FROM daily_tasks
      WHERE task_date >= ? AND task_date <= ?
      GROUP BY task_date
      ORDER BY task_date ASC
    `).all(start, end);

    res.json(tasks);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// PUT reordered daily tasks
router.put('/reorder', (req, res) => {
  try {
    const { date, taskIds } = req.body;

    if (
      !date ||
      !Array.isArray(taskIds) ||
      !taskIds.every(id => Number.isInteger(id)) ||
      new Set(taskIds).size !== taskIds.length
    ) {
      return res.status(400).json({
        error: 'A valid date and list of unique task IDs are required'
      });
    }

    const existingTasks = db.prepare(`
      SELECT id
      FROM daily_tasks
      WHERE task_date = ?
    `).all(date);

    const existingIds = existingTasks.map(task => task.id);

    if (
      existingIds.length !== taskIds.length ||
      !existingIds.every(id => taskIds.includes(id))
    ) {
      return res.status(400).json({
        error: 'Task IDs must match all tasks for the selected date'
      });
    }

    const reorderTasks = db.transaction(() => {
      // First move positions out of the normal range.
      db.prepare(`
        UPDATE daily_tasks
        SET position = position + ?
        WHERE task_date = ?
      `).run(existingIds.length + taskIds.length + 1, date);

      // Then assign the new sequential positions.
      const updatePosition = db.prepare(`
        UPDATE daily_tasks
        SET position = ?
        WHERE id = ? AND task_date = ?
      `);

      taskIds.forEach((id, index) => {
        updatePosition.run(index, id, date);
      });
    });

    reorderTasks();

    const updatedTasks = db.prepare(`
      SELECT *
      FROM daily_tasks
      WHERE task_date = ?
      ORDER BY position ASC, id ASC
    `).all(date);

    res.json(updatedTasks);

  } catch (error) {
    console.error('Error reordering daily tasks:', error);

    res.status(500).json({
      error: error.message
    });
  }
});


// POST an additional reading chapter for a specific book
router.post('/next-chapter', (req, res) => {
  try {
    const today = getToday();
    const { bookId } = req.body;

    if (!Number.isInteger(bookId)) {
      return res.status(400).json({
        error: 'A valid book ID is required'
      });
    }

    const addNextChapter = db.transaction(() => {
      // Reconcile progress for all books first.
      syncReadingProgress();

      // Retrieve the requested active book.
      const book = db.prepare(`
        SELECT *
        FROM reading_books
        WHERE id = ?
          AND status = 'reading'
      `).get(bookId);

      if (!book) {
        return {
          error: 'This book is not currently active.',
          status: 404
        };
      }

      // The immediately preceding chapter must have been completed today.
      const previousChapter = db.prepare(`
        SELECT id
        FROM daily_tasks
        WHERE default_task_id = ?
          AND task_date = ?
          AND reading_chapter = ?
          AND completed = 1
          AND reading_advanced = 1
      `).get(
        book.default_task_id,
        today,
        book.current_chapter - 1
      );

      if (!previousChapter) {
        return {
          error: "Complete today's scheduled chapter before adding another.",
          status: 409
        };
      }

      // Do not create the same chapter twice on one day.
      const existingChapter = db.prepare(`
        SELECT id
        FROM daily_tasks
        WHERE default_task_id = ?
          AND task_date = ?
          AND reading_chapter = ?
      `).get(
        book.default_task_id,
        today,
        book.current_chapter
      );

      if (existingChapter) {
        return {
          error: 'This chapter is already on today’s checklist.',
          status: 409
        };
      }

      const nextPosition = db.prepare(`
        SELECT COALESCE(MAX(position), -1) + 1 AS position
        FROM daily_tasks
        WHERE task_date = ?
      `).get(today).position;

      const title =
        `Read ${book.book_title} — Chapter ${book.current_chapter}`;

      const result = db.prepare(`
        INSERT INTO daily_tasks (
          title,
          task_date,
          completed,
          default_task_id,
          position,
          reading_chapter
        )
        VALUES (?, ?, 0, ?, ?, ?)
      `).run(
        title,
        today,
        book.default_task_id,
        nextPosition,
        book.current_chapter
      );

      return {
        task: db.prepare(`
          SELECT *
          FROM daily_tasks
          WHERE id = ?
        `).get(result.lastInsertRowid)
      };
    });

    const result = addNextChapter();

    if (result.error) {
      return res.status(result.status).json({
        error: result.error
      });
    }

    res.status(201).json(result.task);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// PATCH task completion status, title, or category
router.patch('/:id', (req, res) => {
  try {
    const { completed, title, category_id } = req.body;
    const taskId = req.params.id;

    // Update completion status
    if (completed !== undefined) {
      if (
        completed !== 0 && completed !== 1 &&
        completed !== true && completed !== false
      ) {
        return res.status(400).json({
          error: 'Valid completion status is required'
        });
      }

      const nextCompleted = Number(completed);

      const updateTask = db.transaction(() => {
        const task = db.prepare(`
          SELECT *
          FROM daily_tasks
          WHERE id = ?
        `).get(taskId);

        if (!task) {
          return null;
        }

        db.prepare(`
          UPDATE daily_tasks
          SET completed = ?
          WHERE id = ?
        `).run(nextCompleted, taskId);

        syncReadingProgress();

        return db.prepare(`
          SELECT *
          FROM daily_tasks
          WHERE id = ?
        `).get(taskId);
      });

      const updatedTask = updateTask();

      if (!updatedTask) {
        return res.status(404).json({
          error: 'Task not found'
        });
      }

      return res.json(updatedTask);
    }

    // Update task title
    else if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          error: 'A valid task title is required'
        });
      }

      const result = db.prepare(`
        UPDATE daily_tasks
        SET title = ?
        WHERE id = ?
      `).run(title.trim(), taskId);

      if (result.changes === 0) {
        return res.status(404).json({
          error: 'Task not found'
        });
      }

      const updatedTask = db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE id = ?
      `).get(taskId);

      return res.json(updatedTask);
    }

    // Update task category
    else if (category_id !== undefined) {
      if (category_id !== null && !Number.isInteger(category_id)) {
        return res.status(400).json({
          error: 'A valid category is required'
        });
      }

      if (category_id !== null) {
        const category = db.prepare(`
          SELECT id
          FROM task_categories
          WHERE id = ?
        `).get(category_id);

        if (!category) {
          return res.status(400).json({
            error: 'Category not found'
          });
        }
      }

      const result = db.prepare(`
        UPDATE daily_tasks
        SET category_id = ?
        WHERE id = ?
      `).run(category_id, taskId);

      if (result.changes === 0) {
        return res.status(404).json({
          error: 'Task not found'
        });
      }

      const updatedTask = db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE id = ?
      `).get(taskId);

      return res.json(updatedTask);
    }

    else {
      return res.status(400).json({
        error: 'A task title, completion status, or category is required'
      });
    }

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE a daily task
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare(`
      DELETE FROM daily_tasks
      WHERE id = ?
    `).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json({ message: 'Daily task deleted' });

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
