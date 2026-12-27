
const express = require('express');
const router = express.Router();

const db = require('../database/db');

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

// PATCH recurring task title and/or active status
router.patch('/:id', (req, res) => {
  try {
    const { title, active, category_id } = req.body

    const updates = []
    const values = []

    if (title !== undefined) {
      if (typeof title !== 'string' || !title.trim()) {
        return res.status(400).json({
          error: 'Task title cannot be empty'
        })
      }

      updates.push('title = ?')
      values.push(title.trim())
    }

    if (active !== undefined) {
      if (
        active !== true &&
        active !== false &&
        active !== 0 &&
        active !== 1
      ) {
        return res.status(400).json({
          error: 'A valid active status is required'
        })
      }

      updates.push('active = ?')
      values.push(Number(active))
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

    updates.push('category_id = ?')
    values.push(category_id)
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'No valid fields provided to update'
      })
    }

    values.push(req.params.id)

    const result = db.prepare(`
      UPDATE default_tasks
      SET ${updates.join(', ')}
      WHERE id = ?
    `).run(...values)

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Recurring task not found'
      })
    }

    const updatedTask = db.prepare(`
      SELECT *
      FROM default_tasks
      WHERE id = ?
    `).get(req.params.id)

    res.json(updatedTask)
  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})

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
