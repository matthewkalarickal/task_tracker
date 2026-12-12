
const express = require('express');
const router = express.Router();

const db = require('../database/db');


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
            INSERT INTO daily_tasks (title, task_date, default_task_id, position)
            SELECT
                title,
                ?,
                id,
                ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) - 1
            FROM default_tasks
            WHERE active = 1
            `).run(date);
      });


      initialize();
    }

    // Add any missing recurring tasks to today and future checklists
    // Existing tasks and completion statuses are preserved.
    if (date > today) {
      const syncRecurringTasks = db.prepare(`
        INSERT INTO daily_tasks (title, task_date, default_task_id, position)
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
            )
            - 1
        FROM default_tasks
        WHERE default_tasks.active = 1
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

    // Verify that the submitted IDs match all tasks for this date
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

    // Save the new positions
    const updatePosition = db.prepare(`
      UPDATE daily_tasks
      SET position = ?
      WHERE id = ? AND task_date = ?
    `);

    const reorderTasks = db.transaction(() => {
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
    res.status(500).json({ error: error.message });
  }
});


// POST a new daily task
router.post('/', (req, res) => {
  try {
    const { title, date, defaultTaskId } = req.body;

    if (!title || !title.trim() || !date) {
      return res.status(400).json({
        error: 'Task title and date are required'
      });
    }

    // Get the next available position for this date
    const nextPosition = db.prepare(`
      SELECT COALESCE(MAX(position), -1) + 1 AS nextPosition
      FROM daily_tasks
      WHERE task_date = ?
    `).get(date).nextPosition;

    const result = db.prepare(`
      INSERT INTO daily_tasks (
        title,
        task_date,
        default_task_id,
        position
      )
      VALUES (?, ?, ?, ?)
    `).run(
      title.trim(),
      date,
      defaultTaskId || null,
      nextPosition
    );

    const newTask = db.prepare(`
      SELECT * FROM daily_tasks
      WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newTask);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});



// PATCH task completion status or title
router.patch('/:id', (req, res) => {
  try {
    const { completed, title } = req.body;
    const taskId = req.params.id;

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

        // Advance reading progress only once per daily task
        if (
          nextCompleted === 1 &&
          task.completed === 0 &&
          task.reading_advanced === 0 &&
          task.default_task_id !== null
        ) {
          const tracker = db.prepare(`
            SELECT *
            FROM reading_tracker
            WHERE id = 1
              AND default_task_id = ?
              AND status = 'reading'
          `).get(task.default_task_id);

          if (tracker) {
            let nextTitle;
            let nextChapter = tracker.current_chapter;
            let nextStatus = 'reading';

            if (tracker.current_chapter < tracker.total_chapters) {
              // Advance to the next chapter
              nextChapter = tracker.current_chapter + 1;

              nextTitle = `Read ${tracker.book_title} — Chapter ${nextChapter}`;
            } else {
              // The book is finished
              nextStatus = 'needs_new_book';
              nextTitle = 'Find a new book';

              // Save the completed book to permanent reading history
              db.prepare(`
                  INSERT INTO finished_books (book_title, total_chapters)
                  VALUES (?, ?)
              `).run(tracker.book_title, tracker.total_chapters);
            }

            // Update the reading tracker
            db.prepare(`
              UPDATE reading_tracker
              SET current_chapter = ?,
                  status = ?
              WHERE id = 1
            `).run(nextChapter, nextStatus);

            // Update the recurring task template
            db.prepare(`
              UPDATE default_tasks
              SET title = ?
              WHERE id = ?
            `).run(nextTitle, tracker.default_task_id);

            // Update existing future incomplete tasks.
            // Completed tasks and historical titles remain unchanged.
            db.prepare(`
              UPDATE daily_tasks
              SET title = ?
              WHERE default_task_id = ?
                AND task_date > ?
                AND completed = 0
            `).run(
              nextTitle,
              tracker.default_task_id,
              task.task_date
            );

            // Record that this task already advanced the tracker
            db.prepare(`
              UPDATE daily_tasks
              SET reading_advanced = 1
              WHERE id = ?
            `).run(taskId);
          }
        }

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

    } else if (title !== undefined) {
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

    } else {
      return res.status(400).json({
        error: 'A task title or completion status is required'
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
