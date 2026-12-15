
const { execFile } = require('child_process');
const { promisify } = require('util');
const path = require('path');
const os = require('os');
const fs = require('fs/promises');
const crypto = require('crypto');

const db = require('../database/db');

const execFileAsync = promisify(execFile);

const calendarAppPath = path.join(
  __dirname,
  '..',
  'apple-calendar',
  'KaizenCalendarNative.app'
);

async function syncAppleCalendar() {
  const outputPath = path.join(
    os.tmpdir(),
    `kaizen-calendar-${crypto.randomUUID()}.json`
  );

  try {
    // Launch the native app through macOS LaunchServices.
    await execFileAsync(
      'open',
      [
        '-W',
        '-n',
        calendarAppPath,
        '--args',
        '--output',
        outputPath
      ],
      {
        timeout: 120000
      }
    );

    // Read the JSON produced by the native app.
    let result;

    try {
      const output = await fs.readFile(outputPath, 'utf8');
      result = JSON.parse(output);
    } catch {
      throw new Error(
        'Calendar app did not produce a valid result file.'
      );
    }

    if (
      !result.success ||
      !Array.isArray(result.events)
    ) {
      throw new Error(
        result.error || 'Calendar synchronization failed.'
      );
    }

    const events = result.events;
    const syncTimestamp = new Date().toISOString();

    // Validate imported events before changing the database.
    for (const event of events) {
      if (
        !event.eventIdentifier ||
        !event.title ||
        !event.startDate ||
        !event.endDate
      ) {
        throw new Error(
          'Calendar reader returned an incomplete event.'
        );
      }
    }

    function getLocalDateStart(daysFromToday = 0) {
      const date = new Date();

      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() + daysFromToday);

      return date.toISOString();
    }

    const startDate = getLocalDateStart(0);
    const endDate = getLocalDateStart(result.syncWindowDays || 30);

    // Import events and remove outdated entries within the sync window.
    const updateDatabase = db.transaction(() => {
      const upsertEvent = db.prepare(`
        INSERT INTO apple_calendar_events (
          event_identifier,
          title,
          start_date,
          end_date,
          is_all_day,
          calendar_title,
          location,
          notes,
          last_synced_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(event_identifier, start_date)
        DO UPDATE SET
          title = excluded.title,
          end_date = excluded.end_date,
          is_all_day = excluded.is_all_day,
          calendar_title = excluded.calendar_title,
          location = excluded.location,
          notes = excluded.notes,
          last_synced_at = excluded.last_synced_at
      `);

      for (const event of events) {
        upsertEvent.run(
          event.eventIdentifier,
          event.title,
          event.startDate,
          event.endDate,
          Number(event.isAllDay),
          event.calendarTitle || '',
          event.location || '',
          event.notes || '',
          syncTimestamp
        );
      }

      db.prepare(`
        DELETE FROM apple_calendar_events
        WHERE start_date >= ?
          AND start_date < ?
          AND last_synced_at != ?
      `).run(startDate, endDate, syncTimestamp);
    });

    updateDatabase();

    return {
      success: true,
      eventCount: events.length,
      syncWindowDays: result.syncWindowDays || 30
    };

  } finally {
    // Remove the temporary result file.
    await fs.unlink(outputPath).catch(() => {});
  }
}

module.exports = {
  syncAppleCalendar
};
