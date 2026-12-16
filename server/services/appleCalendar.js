
const { execFile } = require('child_process');
const { promisify } = require('util');
const path = require('path');
const os = require('os');
const fs = require('fs/promises');
const crypto = require('crypto');

const db = require('../database/db');

const execFileAsync = promisify(execFile);

const calendarAppPath = process.env.KAIZEN_CALENDAR_APP_PATH ||
  path.join(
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
      !Array.isArray(result.events) ||
      !Array.isArray(result.calendars)
    ) {
      throw new Error('Calendar app did not return valid events and calendars.');
    }

    const events = result.events;
    const syncTimestamp = new Date().toISOString();

    const calendars = result.calendars;

    for (const calendar of calendars) {
      if (
        !calendar.calendarIdentifier ||
        !calendar.calendarTitle
      ) {
        throw new Error(
          'Calendar reader returned an incomplete calendar.'
        );
      }
    }

    // Validate imported events before changing the database.
    for (const event of events) {
      if (
        !event.eventIdentifier ||
        !event.calendarIdentifier ||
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
      // Refresh available Apple Calendars without overwriting saved preferences.
      const upsertCalendar = db.prepare(`
        INSERT INTO apple_calendar_sources (
          calendar_identifier,
          calendar_title,
          calendar_source,
          calendar_source_type,
          last_seen_at
        )
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(calendar_identifier)
        DO UPDATE SET
          calendar_title = excluded.calendar_title,
          calendar_source = excluded.calendar_source,
          calendar_source_type = excluded.calendar_source_type,
          last_seen_at = excluded.last_seen_at
      `);

      for (const calendar of calendars) {
        upsertCalendar.run(
          calendar.calendarIdentifier,
          calendar.calendarTitle,
          calendar.calendarSource || '',
          calendar.calendarSourceType ?? null,
          syncTimestamp
        );
      }

      const upsertEvent = db.prepare(`
        INSERT INTO apple_calendar_events (
          event_identifier,
          calendar_identifier,
          title,
          start_date,
          end_date,
          is_all_day,
          calendar_title,
          location,
          notes,
          last_synced_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(event_identifier, start_date)
        DO UPDATE SET
          calendar_identifier = excluded.calendar_identifier,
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
          event.calendarIdentifier,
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
      syncWindowDays: result.syncWindowDays || 30,
      calendars: result.calendars
    };

  } finally {
    // Remove the temporary result file.
    await fs.unlink(outputPath).catch(() => {});
  }
}

module.exports = {
  syncAppleCalendar
};
