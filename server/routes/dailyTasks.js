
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

    if (completed !== undefined) {
      if (
        completed !== 0 && completed !== 1 &&
        completed !== true && completed !== false
      ) {
        return res.status(400).json({
          error: 'Valid completion status is required'
        });
      }

      db.prepare(`
        UPDATE daily_tasks
        SET completed = ?
        WHERE id = ?
      `).run(Number(completed), req.params.id);

    } else if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          error: 'A valid task title is required'
        });
      }

      db.prepare(`
        UPDATE daily_tasks
        SET title = ?
        WHERE id = ?
      `).run(title.trim(), req.params.id);

    } else {
      return res.status(400).json({
        error: 'A task title or completion status is required'
      });
    }

    const updatedTask = db.prepare(`
      SELECT * FROM daily_tasks
      WHERE id = ?
    `).get(req.params.id);

    if (!updatedTask) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json(updatedTask);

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
