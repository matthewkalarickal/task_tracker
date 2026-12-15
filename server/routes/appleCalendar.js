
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

// PATCH /api/apple-calendar/:id/completion
// Update Kaizen's local completion status for an Apple Calendar event.
router.patch('/:id/completion', (req, res) => {
  try {
    const eventId = Number(req.params.id);
    const { completed } = req.body;

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return res.status(400).json({
        error: 'A valid event ID is required.'
      });
    }

    if (typeof completed !== 'boolean') {
      return res.status(400).json({
        error: 'Completion status must be a boolean.'
      });
    }

    const event = db.prepare(`
      SELECT id
      FROM apple_calendar_events
      WHERE id = ?
    `).get(eventId);

    if (!event) {
      return res.status(404).json({
        error: 'Apple Calendar event not found.'
      });
    }

    db.prepare(`
      INSERT INTO apple_calendar_event_completions (
        event_id,
        completed,
        updated_at
      )
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(event_id)
      DO UPDATE SET
        completed = excluded.completed,
        updated_at = CURRENT_TIMESTAMP
    `).run(eventId, Number(completed));

    res.json({
      success: true,
      eventId,
      completed
    });
  } catch (error) {
    console.error('Apple Calendar completion update error:', error);

    res.status(500).json({
      error: error.message
    });
  }
});

// GET /api/apple-calendar/calendars
// Retrieve available Apple Calendar sources.
router.get('/calendars', (req, res) => {
  try {
    const calendars = db.prepare(`
      SELECT
        calendar_identifier,
        calendar_title,
        calendar_source,
        calendar_source_type,
        is_selected
      FROM apple_calendar_sources
      ORDER BY calendar_title COLLATE NOCASE ASC,
              calendar_source COLLATE NOCASE ASC
    `).all();

    res.json(calendars);
  } catch (error) {
    console.error('Apple Calendar sources retrieval error:', error);

    res.status(500).json({
      error: error.message
    });
  }
});

// PUT /api/apple-calendar/calendars/selection
// Save the user's selected Apple Calendars.
router.put('/calendars/selection', (req, res) => {
  try {
    const { selectedCalendarIdentifiers } = req.body;

    if (
      !Array.isArray(selectedCalendarIdentifiers) ||
      !selectedCalendarIdentifiers.every(id => typeof id === 'string')
    ) {
      return res.status(400).json({
        error: 'selectedCalendarIdentifiers must be an array of strings.'
      });
    }

    const updateSelection = db.transaction(() => {
      // Deselect all calendars first.
      db.prepare(`
        UPDATE apple_calendar_sources
        SET is_selected = 0
      `).run();

      // Select the calendars included in the request.
      const selectCalendar = db.prepare(`
        UPDATE apple_calendar_sources
        SET is_selected = 1
        WHERE calendar_identifier = ?
      `);

      for (const identifier of selectedCalendarIdentifiers) {
        selectCalendar.run(identifier);
      }
    });

    updateSelection();

    const calendars = db.prepare(`
      SELECT
        calendar_identifier,
        calendar_title,
        calendar_source,
        calendar_source_type,
        is_selected
      FROM apple_calendar_sources
      ORDER BY calendar_title COLLATE NOCASE ASC,
              calendar_source COLLATE NOCASE ASC
    `).all();

    res.json({
      success: true,
      calendars
    });
  } catch (error) {
    console.error('Apple Calendar selection update error:', error);

    res.status(500).json({
      error: error.message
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

    const rangeStart = new Date(`${start}T00:00:00`).toISOString()
    const rangeEnd = new Date(`${end}T00:00:00`)

    rangeEnd.setDate(rangeEnd.getDate() + 1)

    const events = db.prepare(`
      SELECT
        events.*,
        COALESCE(completions.completed, 0) AS completed
      FROM apple_calendar_events AS events
      INNER JOIN apple_calendar_sources AS sources
        ON sources.calendar_identifier = events.calendar_identifier
        AND sources.is_selected = 1
      LEFT JOIN apple_calendar_event_completions AS completions
        ON completions.event_id = events.id
      WHERE events.start_date < ?
        AND events.end_date > ?
      ORDER BY events.start_date ASC
    `).all(
      rangeEnd.toISOString(),
      rangeStart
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
