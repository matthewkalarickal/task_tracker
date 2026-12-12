
const express = require('express');
const router = express.Router();

const db = require('../database/db');

// GET all categories
router.get('/', (req, res) => {
  try {
    const categories = db.prepare(`
      SELECT *
      FROM task_categories
      ORDER BY name COLLATE NOCASE ASC, id ASC
    `).all();

    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST a new category
router.post('/', (req, res) => {
  try {
    const { name, icon, color } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: 'Category name is required'
      });
    }

    const result = db.prepare(`
      INSERT INTO task_categories (name, icon, color)
      VALUES (?, ?, ?)
    `).run(
      name.trim(),
      typeof icon === 'string' && icon.trim() ? icon.trim() : 'folder',
      typeof color === 'string' && color.trim() ? color.trim() : '#8B5CF6'
    );

    const category = db.prepare(`
      SELECT *
      FROM task_categories
      WHERE id = ?
    `).get(result.lastInsertRowid);

    res.status(201).json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PATCH a category
router.patch('/:id', (req, res) => {
  try {
    const { name, icon, color } = req.body;

    const updates = [];
    const values = [];

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({
          error: 'Category name cannot be empty'
        });
      }

      updates.push('name = ?');
      values.push(name.trim());
    }

    if (icon !== undefined) {
      if (typeof icon !== 'string' || !icon.trim()) {
        return res.status(400).json({
          error: 'A valid category icon is required'
        });
      }

      updates.push('icon = ?');
      values.push(icon.trim());
    }

    if (color !== undefined) {
      if (typeof color !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(color)) {
        return res.status(400).json({
          error: 'A valid hex color is required'
        });
      }

      updates.push('color = ?');
      values.push(color);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        error: 'No valid fields provided to update'
      });
    }

    values.push(req.params.id);

    const result = db.prepare(`
      UPDATE task_categories
      SET ${updates.join(', ')}
      WHERE id = ?
    `).run(...values);

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Category not found'
      });
    }

    const category = db.prepare(`
      SELECT *
      FROM task_categories
      WHERE id = ?
    `).get(req.params.id);

    res.json(category);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE a category
router.delete('/:id', (req, res) => {
  try {
    const result = db.prepare(`
      DELETE FROM task_categories
      WHERE id = ?
    `).run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        error: 'Category not found'
      });
    }

    res.json({
      message: 'Category deleted'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
