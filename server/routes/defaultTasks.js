const express = require('express');
const router = express.Router();

const db = require('../database/db');
const { syncReadingProgress, getToday } = require('./reading-progress');

// GET all default tasks (active and inactive)
router.get('/', (req, res) => {
  try {
    const tasks = db.prepare(`
      SELECT *
      FROM default_tasks
      WHERE deleted = 0
      ORDER BY active DESC, position ASC, id ASC
    `).all();

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST a new default task
router.post('/', (req, res) => {
  try {
    const { title, category_id } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        error: 'Task title is required'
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

    const nextPosition = db.prepare(`
      SELECT COALESCE(MAX(position), -1) + 1 AS position
      FROM default_tasks
      WHERE deleted = 0
    `).get().position;

    const result = db.prepare(`
      INSERT INTO default_tasks (title, category_id, position)
      VALUES (?, ?, ?)
    `).run(title.trim(), category_id ?? null, nextPosition);

    const newTask = db.prepare(`
      SELECT * FROM default_tasks WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newTask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT reorder recurring tasks
router.put('/reorder', (req, res) => {
  try {
    const { taskIds } = req.body;

    if (
      !Array.isArray(taskIds) ||
      !taskIds.every(id => Number.isInteger(id)) ||
      new Set(taskIds).size !== taskIds.length
    ) {
      return res.status(400).json({
        error: 'A valid list of recurring task IDs is required'
      });
    }

    const existingTasks = db.prepare(`
      SELECT id
      FROM default_tasks
      WHERE deleted = 0
    `).all();

    const existingIds = existingTasks.map(task => task.id);

    if (
      existingIds.length !== taskIds.length ||
      !existingIds.every(id => taskIds.includes(id))
    ) {
      return res.status(400).json({
        error: 'Task IDs must match all recurring tasks'
      });
    }

    const reorderTasks = db.transaction(() => {
      db.prepare(`
        UPDATE default_tasks
        SET position = position + ?
        WHERE deleted = 0
      `).run(existingIds.length + 1);

      const updatePosition = db.prepare(`
        UPDATE default_tasks
        SET position = ?
        WHERE id = ?
      `);

      taskIds.forEach((id, index) => {
        updatePosition.run(index, id);
      });
    });

    reorderTasks();

    const updatedTasks = db.prepare(`
      SELECT *
      FROM default_tasks
      WHERE deleted = 0
      ORDER BY active DESC, position ASC, id ASC
    `).all();

    res.json(updatedTasks);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH recurring task title, active status, and/or category.
// Reading tasks also keep their reading_books status synchronized so that
// syncReadingProgress() does not reactivate a manually paused book on reload.
router.patch('/:id', (req, res) => {
  try {
    const taskId = Number(req.params.id);
    const { title, active, category_id } = req.body;

    if (!Number.isInteger(taskId) || taskId < 1) {
      return res.status(400).json({
        error: 'A valid recurring task ID is required'
      });
    }

    const updates = [];
    const values = [];

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          error: 'Task title cannot be empty'
        });
      }

      updates.push('title = ?');
      values.push(title.trim());
    }

    let activeValue;
    if (active !== undefined) {
      if (
        active !== true &&
        active !== false &&
        active !== 0 &&
        active !== 1
      ) {
        return res.status(400).json({
          error: 'A valid active status is required'
        });
      }

      activeValue = Number(active);
      updates.push('active = ?');
      values.push(activeValue);
    }

    if (category_id !== undefined) {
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

      updates.push('category_id = ?');
      values.push(category_id);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'No valid fields provided to update'
      });
    }

    const updateTask = db.transaction(() => {
      const existingTask = db.prepare(`
        SELECT id
        FROM default_tasks
        WHERE id = ? AND deleted = 0
      `).get(taskId);

      if (!existingTask) return null;

      values.push(taskId);

      db.prepare(`
        UPDATE default_tasks
        SET ${updates.join(', ')}
        WHERE id = ? AND deleted = 0
      `).run(...values);

      // Only reading books in reading/paused status are affected. Completed
      // books remain completed if their historical recurring task is edited.
      if (activeValue !== undefined) {
        const book = db.prepare(`
          SELECT id, status, default_task_id
          FROM reading_books
          WHERE default_task_id = ?
            AND status IN ('reading', 'paused')
          LIMIT 1
        `).get(taskId);

        if (book && activeValue === 0) {
          db.prepare(`
            UPDATE reading_books
            SET status = 'paused'
            WHERE id = ?
          `).run(book.id);

          // Preserve today's checklist, but remove future incomplete chapters.
          db.prepare(`
            DELETE FROM daily_tasks
            WHERE default_task_id = ?
              AND task_date > ?
              AND completed = 0
          `).run(taskId, getToday());
        } else if (book && activeValue === 1) {
          db.prepare(`
            UPDATE reading_books
            SET status = 'reading'
            WHERE id = ?
          `).run(book.id);

          // Rebuild any missing future reading tasks. Today's checklist is
          // deliberately untouched by syncReadingProgress().
          syncReadingProgress();
        }
      }

      return db.prepare(`
        SELECT *
        FROM default_tasks
        WHERE id = ?
      `).get(taskId);
    });

    const updatedTask = updateTask();

    if (!updatedTask) {
      return res.status(404).json({
        error: 'Recurring task not found'
      });
    }

    res.json(updatedTask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE (soft-delete) a recurring task
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare(`
      UPDATE default_tasks
      SET active = 0,
          deleted = 1
      WHERE id = ?
        AND deleted = 0
    `).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Recurring task not found'
      });
    }

    res.json({ message: 'Recurring task deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
