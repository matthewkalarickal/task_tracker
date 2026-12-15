
const express = require('express');
const router = express.Router();

const db = require('../database/db');
const { syncAppleCalendar } = require('../services/appleCalendar');

// POST /api/apple-calendar/sync
// Import and update Apple Calendar events.
router.post('/sync', async (req, res) => {
  try {
    const result = await syncAppleCalendar();

    res.json(result);
  } catch (error) {
    console.error('Apple Calendar sync error:', error);

    res.status(500).json({
      error: error.message || 'Apple Calendar synchronization failed.'
    });
  }
});

// GET /api/apple-calendar
// Retrieve imported events for a date range.
router.get('/', (req, res) => {
  try {
    const { start, end } = req.query;

    if (!start || !end) {
      return res.status(400).json({
        error: 'Start and end dates are required.'
      });
    }

    const events = db.prepare(`
      SELECT *
      FROM apple_calendar_events
      WHERE start_date < ?
        AND end_date >= ?
      ORDER BY start_date ASC
    `).all(
      `${end}T23:59:59.999`,
      `${start}T00:00:00`
    );

    res.json(events);
  } catch (error) {
    console.error('Apple Calendar retrieval error:', error);

    res.status(500).json({
      error: error.message
    });
  }
});

module.exports = router;
