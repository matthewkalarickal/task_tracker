
const express = require('express');
const router = express.Router();

const db = require('../database/db');

// GET all active default tasks
router.get('/', (req, res) => {
  try {
    const tasks = db.prepare(`
      SELECT *
      FROM default_tasks
      WHERE active = 1
      ORDER BY position ASC, id ASC
    `).all();

    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST a new default task
router.post('/', (req, res) => {
  try {
    const { title } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        error: 'Task title is required'
      });
    }

    const result = db.prepare(`
      INSERT INTO default_tasks (title)
      VALUES (?)
    `).run(title.trim());

    const newTask = db.prepare(`
      SELECT * FROM default_tasks WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(newTask);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE (deactivate) a default task
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare(`
      UPDATE default_tasks
      SET active = 0
      WHERE id = ?
    `).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Task not found'
      });
    }

    res.json({ message: 'Default task deactivated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
