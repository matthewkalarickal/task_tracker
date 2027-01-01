const express = require('express');
const router = express.Router();

const db = require('../database/db');
const { getToday } = require('./reading-progress');

function formatDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');
}

function addDays(dateString, amount) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}

function getMonday(dateString) {
  const date = new Date(`${dateString}T00:00:00.000Z`);
  const day = date.getUTCDay();
  date.setUTCDate(date.getUTCDate() - ((day + 6) % 7));
  return date.toISOString().slice(0, 10);
}

function getMonthStart(dateString) {
  return `${dateString.slice(0, 7)}-01`;
}

function getMonthEnd(dateString) {
  const date = new Date(`${dateString.slice(0, 7)}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + 1);
  date.setUTCDate(0);
  return date.toISOString().slice(0, 10);
}

function getMonthRange(today, monthsBack) {
  const date = new Date(`${today.slice(0, 7)}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() - monthsBack);
  return date.toISOString().slice(0, 7);
}

function getReadingStreaks(readingDates, today) {
  // Ignore future dates so scheduled reading tasks cannot affect streaks.
  const dates = [...new Set(readingDates)]
    .filter(date => date <= today)
    .sort();

  if (dates.length === 0) {
    return {
      current: 0,
      longest: 0,
      lastReadingDate: null
    };
  }

  let longest = 1;
  let run = 1;

  for (let i = 1; i < dates.length; i += 1) {
    if (addDays(dates[i - 1], 1) === dates[i]) {
      run += 1;
    } else {
      run = 1;
    }

    longest = Math.max(longest, run);
  }

  const latest = dates[dates.length - 1];
  let current = 0;

  // A streak remains current if the most recent reading day was today
  // or yesterday. This avoids breaking a streak early in the day.
  if (latest === today || latest === addDays(today, -1)) {
    current = 1;
    let cursor = latest;

    for (let i = dates.length - 2; i >= 0; i -= 1) {
      if (dates[i] === addDays(cursor, -1)) {
        current += 1;
        cursor = dates[i];
      } else {
        break;
      }
    }
  }

  return {
    current,
    longest,
    lastReadingDate: latest
  };
}

function ensureGoals() {
  db.prepare(`
    INSERT OR IGNORE INTO reading_goals (id)
    VALUES (1)
  `).run();

  return db.prepare(`
    SELECT
      daily_chapter_target,
      weekly_reading_days_target,
      updated_at
    FROM reading_goals
    WHERE id = 1
  `).get();
}

// GET all History analytics.
router.get('/', (req, res) => {
  try {
    const today = getToday();
    const tomorrow = addDays(today, 1);
    const currentYear = today.slice(0, 4);
    const yearStart = `${currentYear}-01-01`;
    const dailyStart = addDays(today, -89);
    const currentWeekStart = getMonday(today);
    const monthStart = getMonthRange(today, 11);

    const goals = ensureGoals();

    // Historical productivity excludes future-dated tasks throughout.
    const allTime = db.prepare(`
      SELECT
        COUNT(*) AS total_tasks,
        COALESCE(SUM(completed), 0) AS completed_tasks,
        COUNT(DISTINCT CASE
          WHEN completed = 1 THEN task_date
        END) AS productive_days,
        COUNT(DISTINCT task_date) AS scheduled_days
      FROM daily_tasks
      WHERE task_date <= ?
    `).get(today);

    const perfectDays = db.prepare(`
      SELECT COUNT(*) AS count
      FROM (
        SELECT task_date
        FROM daily_tasks
        WHERE task_date <= ?
        GROUP BY task_date
        HAVING COUNT(*) > 0
          AND SUM(completed) = COUNT(*)
      )
    `).get(today).count;

    const bestDay = db.prepare(`
      SELECT
        task_date,
        COUNT(*) AS total_tasks,
        SUM(completed) AS completed_tasks
      FROM daily_tasks
      WHERE task_date <= ?
      GROUP BY task_date
      HAVING SUM(completed) > 0
      ORDER BY SUM(completed) DESC, task_date ASC
      LIMIT 1
    `).get(today) || null;

    const dailyRows = db.prepare(`
      SELECT
        task_date,
        COUNT(*) AS total_tasks,
        COALESCE(SUM(completed), 0) AS completed_tasks
      FROM daily_tasks
      WHERE task_date >= ? AND task_date <= ?
      GROUP BY task_date
      ORDER BY task_date ASC
    `).all(dailyStart, today);

    const dailyMap = new Map(
      dailyRows.map(row => [row.task_date, row])
    );

    const daily = [];
    for (let i = 0; i < 90; i += 1) {
      const date = addDays(dailyStart, i);
      const row = dailyMap.get(date);

      daily.push({
        date,
        total_tasks: row ? row.total_tasks : 0,
        completed_tasks: row ? row.completed_tasks : 0
      });
    }

    const monthlyRows = db.prepare(`
      SELECT
        substr(task_date, 1, 7) AS month,
        COUNT(*) AS total_tasks,
        COALESCE(SUM(completed), 0) AS completed_tasks
      FROM daily_tasks
      WHERE task_date >= ? AND task_date <= ?
      GROUP BY substr(task_date, 1, 7)
      ORDER BY month ASC
    `).all(`${monthStart}-01`, today);

    const monthlyMap = new Map(
      monthlyRows.map(row => [row.month, row])
    );

    const monthly = [];
    for (let i = 11; i >= 0; i -= 1) {
      const month = getMonthRange(today, i);
      const row = monthlyMap.get(month);

      monthly.push({
        month,
        total_tasks: row ? row.total_tasks : 0,
        completed_tasks: row ? row.completed_tasks : 0
      });
    }

    const yearly = db.prepare(`
      SELECT
        substr(task_date, 1, 4) AS year,
        COUNT(*) AS total_tasks,
        COALESCE(SUM(completed), 0) AS completed_tasks
      FROM daily_tasks
      WHERE task_date <= ?
      GROUP BY substr(task_date, 1, 4)
      ORDER BY year ASC
    `).all(today);

    const categories = db.prepare(`
      SELECT
        COALESCE(c.name, 'Uncategorized') AS category,
        COUNT(*) AS total_tasks,
        COALESCE(SUM(d.completed), 0) AS completed_tasks
      FROM daily_tasks d
      LEFT JOIN task_categories c ON c.id = d.category_id
      WHERE d.task_date <= ?
      GROUP BY d.category_id, c.name
      ORDER BY total_tasks DESC, category ASC
    `).all(today);

    const readingRows = db.prepare(`
      SELECT DISTINCT task_date
      FROM daily_tasks
      WHERE completed = 1
        AND reading_chapter IS NOT NULL
        AND task_date <= ?
      ORDER BY task_date ASC
    `).all(today);

    const readingDates = readingRows.map(row => row.task_date);
    const streaks = getReadingStreaks(readingDates, today);

    const readingChapters = db.prepare(`
      SELECT
        COUNT(*) AS all_time,
        COALESCE(SUM(CASE WHEN task_date = ? THEN 1 ELSE 0 END), 0) AS today,
        COALESCE(SUM(CASE
          WHEN task_date >= ? AND task_date <= ? THEN 1
          ELSE 0
        END), 0) AS this_week,
        COALESCE(SUM(CASE
          WHEN task_date >= ? AND task_date <= ? THEN 1
          ELSE 0
        END), 0) AS this_year
      FROM daily_tasks
      WHERE completed = 1
        AND reading_chapter IS NOT NULL
        AND task_date <= ?
    `).get(
      today,
      currentWeekStart,
      today,
      yearStart,
      today,
      today
    );

    // The weekly reading goal follows the current calendar week (Monday
    // through today), not the rolling seven-day Weekly Review window.
    const readingDaysThisWeek = readingDates.filter(
      date => date >= currentWeekStart && date <= today
    ).length;

    const finishedBooks = db.prepare(`
      SELECT
        COALESCE(SUM(CASE
          WHEN completed_at IS NULL OR completed_at = '' OR completed_at < ?
          THEN 1 ELSE 0
        END), 0) AS all_time,
        COALESCE(SUM(CASE
          WHEN completed_at >= ? AND completed_at < ?
          THEN 1 ELSE 0
        END), 0) AS this_year
      FROM finished_books
    `).get(tomorrow, yearStart, tomorrow);

    const activeBooks = db.prepare(`
      SELECT COUNT(*) AS count
      FROM reading_books
      WHERE status = 'reading'
    `).get().count;

    const weeklyGoalProgress = {
      target: goals.weekly_reading_days_target,
      completed: readingDaysThisWeek,
      remaining: Math.max(
        0,
        goals.weekly_reading_days_target - readingDaysThisWeek
      )
    };

    const dailyGoalProgress = {
      target: goals.daily_chapter_target,
      completed: readingChapters.today,
      remaining: Math.max(
        0,
        goals.daily_chapter_target - readingChapters.today
      )
    };

    res.json({
      generated_at: today,
      summary: {
        total_tasks: allTime.total_tasks,
        completed_tasks: allTime.completed_tasks,
        completion_rate: allTime.total_tasks
          ? Math.round(
              (allTime.completed_tasks / allTime.total_tasks) * 100
            )
          : 0,
        productive_days: allTime.productive_days,
        scheduled_days: allTime.scheduled_days,
        perfect_days: perfectDays,
        average_completed_per_day: allTime.productive_days
          ? Number(
              (allTime.completed_tasks / allTime.productive_days).toFixed(1)
            )
          : 0,
        best_day: bestDay
      },
      daily,
      monthly,
      yearly,
      categories,
      reading: {
        chapters: readingChapters,
        streaks,
        reading_days_this_week: readingDaysThisWeek,
        weekly_goal: weeklyGoalProgress,
        daily_goal: dailyGoalProgress,
        finished_books: finishedBooks,
        active_books: activeBooks,
        goals
      }
    });
  } catch (error) {
    console.error('Failed to retrieve analytics:', error);
    res.status(500).json({ error: 'Failed to retrieve analytics' });
  }
});

// Update persistent reading goals.
router.put('/reading-goals', (req, res) => {
  try {
    const {
      daily_chapter_target,
      weekly_reading_days_target
    } = req.body;

    if (
      !Number.isInteger(daily_chapter_target) ||
      daily_chapter_target < 1 ||
      daily_chapter_target > 50
    ) {
      return res.status(400).json({
        error: 'Daily chapter target must be an integer between 1 and 50.'
      });
    }

    if (
      !Number.isInteger(weekly_reading_days_target) ||
      weekly_reading_days_target < 1 ||
      weekly_reading_days_target > 7
    ) {
      return res.status(400).json({
        error: 'Weekly reading-day target must be an integer between 1 and 7.'
      });
    }

    db.prepare(`
      INSERT INTO reading_goals (
        id,
        daily_chapter_target,
        weekly_reading_days_target,
        updated_at
      )
      VALUES (1, ?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(id) DO UPDATE SET
        daily_chapter_target = excluded.daily_chapter_target,
        weekly_reading_days_target = excluded.weekly_reading_days_target,
        updated_at = CURRENT_TIMESTAMP
    `).run(daily_chapter_target, weekly_reading_days_target);

    res.json({
      success: true,
      goals: ensureGoals()
    });
  } catch (error) {
    console.error('Failed to update reading goals:', error);
    res.status(500).json({ error: 'Failed to update reading goals' });
  }
});

module.exports = router;
