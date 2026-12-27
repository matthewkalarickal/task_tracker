
const express = require('express');
const router = express.Router();

const db = require('../database/db');

const { syncReadingProgress, getToday } = require('./reading-progress');

function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }

  const date = new Date(`${value}T00:00:00.000Z`)

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
}

function isValidTime(value) {
  return typeof value === 'string' &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
}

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
            INSERT INTO daily_tasks (
              title,
              task_date,
              default_task_id,
              position,
              reading_chapter,
              category_id
            )
            SELECT
              title,
              ?,
              id,
              ROW_NUMBER() OVER (ORDER BY position ASC, id ASC) - 1,
              reading_chapter,
              category_id
            FROM default_tasks
            WHERE active = 1
              AND deleted = 0
            `).run(date);
      });


      initialize();
    }

    // Add any missing recurring tasks to today and future checklists
    // Existing tasks and completion statuses are preserved.
    if (date >= today) {
      const syncRecurringTasks = db.prepare(`  
        INSERT INTO daily_tasks (
          title,
          task_date,
          default_task_id,
          position,
          reading_chapter,
          category_id
        )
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
        ) - 1,
          default_tasks.reading_chapter,
          default_tasks.category_id
        FROM default_tasks
        WHERE default_tasks.active = 1
          AND default_tasks.deleted = 0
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


// POST a new task to a specific day's checklist
router.post('/', (req, res) => {
  try {
    const {
      title,
      date,
      category_id,
      scheduled_date,
      scheduled_time,
      deadline_date,
      deadline_time
    } = req.body;

    if (
      typeof title !== 'string' ||
      !title.trim() ||
      typeof date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return res.status(400).json({
        error: 'A valid task title and date are required'
      });
    }

    if (
      scheduled_date !== undefined &&
      scheduled_date !== null &&
      !isValidDate(scheduled_date)
    ) {
      return res.status(400).json({
        error: 'A valid scheduled date is required'
      })
    }

    if (
      scheduled_time !== undefined &&
      scheduled_time !== null &&
      !isValidTime(scheduled_time)
    ) {
      return res.status(400).json({
        error: 'A valid scheduled time is required'
      })
    }

    // Validate deadline date
    if (
      deadline_date !== undefined &&
      deadline_date !== null &&
      !isValidDate(deadline_date)
    ) {
      return res.status(400).json({
        error: 'A valid deadline date is required'
      })
    }

    // Validate deadline time
    if (
      deadline_time !== undefined &&
      deadline_time !== null &&
      !isValidTime(deadline_time)
    ) {
      return res.status(400).json({
        error: 'A valid deadline time is required'
      })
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

    const addTask = db.transaction(() => {
      // Ensure the day's checklist exists.
      db.prepare(`
        INSERT OR IGNORE INTO daily_checklists (task_date)
        VALUES (?)
      `).run(date);

      // Place the new task at the end of the checklist.
      const nextPosition = db.prepare(`
        SELECT COALESCE(MAX(position), -1) + 1 AS position
        FROM daily_tasks
        WHERE task_date = ?
      `).get(date).position;

      const result = db.prepare(`
        INSERT INTO daily_tasks (
          title,
          task_date,
          completed,
          position,
          category_id,
          scheduled_date,
          scheduled_time,
          deadline_date,
          deadline_time
        )
        VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?)
      `).run(
        title.trim(),
        date,
        nextPosition,
        category_id ?? null,
        scheduled_date ?? null,
        scheduled_time ?? null,
        deadline_date ?? null,
        deadline_time ?? null
      );

      // Retrieve all tasks for this date, including the new task.
        const currentTasks = db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE task_date = ?
        ORDER BY position ASC, id ASC
        `).all(date)

        // Sort timed tasks chronologically.
        // Untimed tasks retain their relative positions.
        const timedTasks = currentTasks
        .filter(task => task.scheduled_time)
        .sort((a, b) =>
            a.scheduled_time.localeCompare(b.scheduled_time)
        )

        let timedIndex = 0

        const orderedTasks = currentTasks.map(task => {
        if (!task.scheduled_time) {
            return task
        }

        return timedTasks[timedIndex++]
        })

        // Temporarily move positions out of the normal range.
        db.prepare(`
        UPDATE daily_tasks
        SET position = position + ?
        WHERE task_date = ?
        `).run(currentTasks.length * 2 + 1, date)

        // Assign the new positions.
        const updatePosition = db.prepare(`
        UPDATE daily_tasks
        SET position = ?
        WHERE id = ?
        `)

        orderedTasks.forEach((task, index) => {
        updatePosition.run(index, task.id)
        })

        // Return the newly created task.
        return db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE id = ?
        `).get(result.lastInsertRowid);
    });

    const task = addTask();

    res.status(201).json(task);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// GET task and deadline summaries for a calendar date range
router.get('/calendar', (req, res) => {
  try {
    const { start, end } = req.query

    if (!start || !end) {
      return res.status(400).json({
        error: 'Start and end dates are required'
      })
    }

    const taskSummaries = db.prepare(`
      SELECT
        task_date,
        COUNT(*) AS total_tasks,
        SUM(completed) AS completed_tasks
      FROM daily_tasks
      WHERE task_date >= ? AND task_date <= ?
      GROUP BY task_date
    `).all(start, end)

    const deadlineTasks = db.prepare(`
      SELECT
        deadline_date,
        deadline_time
      FROM daily_tasks
      WHERE deadline_date >= ?
        AND deadline_date <= ?
        AND completed = 0
    `).all(start, end)

    const today = getToday()
    const now = new Date()
    const currentTime = [
      String(now.getHours()).padStart(2, '0'),
      String(now.getMinutes()).padStart(2, '0')
    ].join(':')

    const todayDate = new Date(`${today}T00:00:00`)
    const upcomingEndDate = new Date(todayDate)
    upcomingEndDate.setDate(upcomingEndDate.getDate() + 7)

    const upcomingEnd = [
      upcomingEndDate.getFullYear(),
      String(upcomingEndDate.getMonth() + 1).padStart(2, '0'),
      String(upcomingEndDate.getDate()).padStart(2, '0')
    ].join('-')

    const calendarMap = new Map()

    taskSummaries.forEach((summary) => {
      calendarMap.set(summary.task_date, {
        task_date: summary.task_date,
        total_tasks: summary.total_tasks,
        completed_tasks: summary.completed_tasks,
        deadline_count: 0,
        deadline_status: null
      })
    })

    const priority = {
      upcoming: 1,
      today: 2,
      overdue: 3
    }

    deadlineTasks.forEach((task) => {
      const deadlineDate = task.deadline_date
      let status = null

      if (deadlineDate < today) {
        status = 'overdue'
      } else if (deadlineDate === today) {
        status =
          task.deadline_time && task.deadline_time < currentTime
            ? 'overdue'
            : 'today'
      } else if (deadlineDate <= upcomingEnd) {
        status = 'upcoming'
      }

      if (!status) return

      const summary = calendarMap.get(deadlineDate) || {
        task_date: deadlineDate,
        total_tasks: 0,
        completed_tasks: 0,
        deadline_count: 0,
        deadline_status: null
      }

      summary.deadline_count += 1

      if (
        !summary.deadline_status ||
        priority[status] > priority[summary.deadline_status]
      ) {
        summary.deadline_status = status
      }

      calendarMap.set(deadlineDate, summary)
    })

    const calendarData = Array.from(calendarMap.values()).sort(
    (a, b) => a.task_date.localeCompare(b.task_date)
    )

    res.json(calendarData)

  } catch (error) {
    res.status(500).json({ error: error.message })
  }
})




// PUT reordered daily tasks
router.put('/reorder', (req, res) => {
  try {
    const {
      date,
      taskIds,
      calendarPlacements
    } = req.body;

    if (
      !date ||
      !Array.isArray(taskIds) ||
      !taskIds.every(id => Number.isInteger(id)) ||
      new Set(taskIds).size !== taskIds.length ||
      (
        calendarPlacements !== undefined &&
        !Array.isArray(calendarPlacements)
      )
    ) {
      return res.status(400).json({
        error: 'A valid date, task IDs, and calendar placements are required'
      });
    }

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

    // Validate calendar placements when provided.
    if (calendarPlacements !== undefined) {
      const placementTaskIds = new Set();

      for (const placement of calendarPlacements) {
        const hasAppleAnchor =
          Number.isInteger(placement.calendar_anchor_id);

        const hasTaskAnchor =
          Number.isInteger(placement.task_anchor_id);

        if (
          !Number.isInteger(placement.task_id) ||
          hasAppleAnchor === hasTaskAnchor ||
          !['before', 'after'].includes(placement.side) ||
          !existingIds.includes(placement.task_id) ||
          placementTaskIds.has(placement.task_id)
        ) {
          return res.status(400).json({
            error: 'Invalid calendar placement'
          });
        }

        placementTaskIds.add(placement.task_id);

        // Only untimed tasks can have manual placements.
        const placedTask = db.prepare(`
          SELECT id, scheduled_time
          FROM daily_tasks
          WHERE id = ? AND task_date = ?
        `).get(placement.task_id, date);

        if (!placedTask || placedTask.scheduled_time) {
          return res.status(400).json({
            error: 'Only untimed tasks can have manual placements'
          });
        }

        // Validate Apple Calendar event anchors.
        if (hasAppleAnchor) {
          const anchorExists = db.prepare(`
            SELECT id
            FROM apple_calendar_events
            WHERE id = ?
          `).get(placement.calendar_anchor_id);

          if (!anchorExists) {
            return res.status(400).json({
              error: 'Apple Calendar anchor not found'
            });
          }
        }

        // Validate timed Kaizen task anchors.
        if (hasTaskAnchor) {
          const anchorExists = db.prepare(`
            SELECT id
            FROM daily_tasks
            WHERE id = ?
              AND task_date = ?
              AND scheduled_time IS NOT NULL
          `).get(placement.task_anchor_id, date);

          if (
            !anchorExists ||
            placement.task_anchor_id === placement.task_id
          ) {
            return res.status(400).json({
              error: 'Timed Kaizen task anchor not found'
            });
          }
        }
      }
    }

    const reorderTasks = db.transaction(() => {
      // Move positions out of the normal range first.
      db.prepare(`
        UPDATE daily_tasks
        SET position = position + ?
        WHERE task_date = ?
      `).run(existingIds.length + taskIds.length + 1, date);

      // Assign new sequential task positions.
      const updatePosition = db.prepare(`
        UPDATE daily_tasks
        SET position = ?
        WHERE id = ? AND task_date = ?
      `);

      taskIds.forEach((id, index) => {
        updatePosition.run(index, id, date);
      });

      // Only update placements when the request includes them.
      // This protects Calendar placements during Dashboard reordering.
      if (calendarPlacements !== undefined) {
        // Clear previous manual placements.
        db.prepare(`
          UPDATE daily_tasks
          SET calendar_anchor_id = NULL,
              task_anchor_id = NULL,
              calendar_anchor_side = NULL
          WHERE task_date = ?
        `).run(date);

        // Save the new manual placements.
        const updatePlacement = db.prepare(`
          UPDATE daily_tasks
          SET calendar_anchor_id = ?,
              task_anchor_id = ?,
              calendar_anchor_side = ?
          WHERE id = ? AND task_date = ?
        `);

        for (const placement of calendarPlacements) {
          updatePlacement.run(
            placement.calendar_anchor_id ?? null,
            placement.task_anchor_id ?? null,
            placement.side,
            placement.task_id,
            date
          );
        }
      }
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
    console.error('Error reordering daily tasks:', error);

    res.status(500).json({
      error: error.message
    });
  }
});


// POST an additional reading chapter for a specific book
router.post('/next-chapter', (req, res) => {
  try {
    const today = getToday();
    const { bookId } = req.body;

    if (!Number.isInteger(bookId)) {
      return res.status(400).json({
        error: 'A valid book ID is required'
      });
    }

    const addNextChapter = db.transaction(() => {
      // Reconcile progress for all books first.
      syncReadingProgress();

      // Retrieve the requested active book.
      const book = db.prepare(`
        SELECT *
        FROM reading_books
        WHERE id = ?
          AND status = 'reading'
      `).get(bookId);

      if (!book) {
        return {
          error: 'This book is not currently active.',
          status: 404
        };
      }

      // The immediately preceding chapter must have been completed today.
      const previousChapter = db.prepare(`
        SELECT id
        FROM daily_tasks
        WHERE default_task_id = ?
          AND task_date = ?
          AND reading_chapter = ?
          AND completed = 1
          AND reading_advanced = 1
      `).get(
        book.default_task_id,
        today,
        book.current_chapter - 1
      );

      if (!previousChapter) {
        return {
          error: "Complete today's scheduled chapter before adding another.",
          status: 409
        };
      }

      // Do not create the same chapter twice on one day.
      const existingChapter = db.prepare(`
        SELECT id
        FROM daily_tasks
        WHERE default_task_id = ?
          AND task_date = ?
          AND reading_chapter = ?
      `).get(
        book.default_task_id,
        today,
        book.current_chapter
      );

      if (existingChapter) {
        return {
          error: 'This chapter is already on today’s checklist.',
          status: 409
        };
      }

      const readingCategory = db.prepare(`
        SELECT id
        FROM task_categories
        WHERE LOWER(name) = 'reading'
        LIMIT 1
      `).get()

      if (!readingCategory) {
        throw new Error('Reading category was not created')
      }

      const nextPosition = db.prepare(`
        SELECT COALESCE(MAX(position), -1) + 1 AS position
        FROM daily_tasks
        WHERE task_date = ?
      `).get(today).position;

      const title =
        `Read ${book.book_title} — Chapter ${book.current_chapter}`;

      const result = db.prepare(`
        INSERT INTO daily_tasks (
            title,
            task_date,
            completed,
            default_task_id,
            position,
            reading_chapter,
            category_id
        )
        VALUES (?, ?, 0, ?, ?, ?, ?)
      `).run(
        title,
        today,
        book.default_task_id,
        nextPosition,
        book.current_chapter,
        readingCategory.id
      )

      return {
        task: db.prepare(`
          SELECT *
          FROM daily_tasks
          WHERE id = ?
        `).get(result.lastInsertRowid)
      };
    });

    const result = addNextChapter();

    if (result.error) {
      return res.status(result.status).json({
        error: result.error
      });
    }

    res.status(201).json(result.task);

  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// PATCH task completion status, title, category, or schedule
router.patch('/:id', (req, res) => {
  try {
    const {
      completed,
      title,
      category_id,
      scheduled_date,
      scheduled_time,
      deadline_date,
      deadline_time
    } = req.body;

    const taskId = req.params.id;

    const hasCompleted = completed !== undefined;
    const hasTitle = title !== undefined;
    const hasCategory = category_id !== undefined;
    const hasScheduledDate = scheduled_date !== undefined;
    const hasScheduledTime = scheduled_time !== undefined;
    const hasDeadlineDate = deadline_date !== undefined;
    const hasDeadlineTime = deadline_time !== undefined;

    // Make sure at least one supported field was provided.
    if (
      !hasCompleted &&
      !hasTitle &&
      !hasCategory &&
      !hasScheduledDate &&
      !hasScheduledTime &&
      !hasDeadlineDate &&
      !hasDeadlineTime
    ) {
      return res.status(400).json({
        error: 'At least one task field is required'
      });
    }

    // Validate completion status.
    if (
      hasCompleted &&
      completed !== 0 && completed !== 1 &&
      completed !== true && completed !== false
    ) {
      return res.status(400).json({
        error: 'Valid completion status is required'
      });
    }

    // Validate title.
    if (hasTitle && (typeof title !== 'string' || !title.trim())) {
      return res.status(400).json({
        error: 'A valid task title is required'
      });
    }

    // Validate category.
    if (hasCategory && category_id !== null) {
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

    // Validate scheduled date.
    if (
      hasScheduledDate &&
      scheduled_date !== null &&
      !isValidDate(scheduled_date)
    ) {
      return res.status(400).json({
        error: 'A valid scheduled date is required'
      });
    }

    // Validate scheduled time.
    if (
      hasScheduledTime &&
      scheduled_time !== null &&
      !isValidTime(scheduled_time)
    ) {
      return res.status(400).json({
        error: 'A valid scheduled time is required'
      });
    }

    // Validate deadline date.
    if (
    hasDeadlineDate &&
    deadline_date !== null &&
    !isValidDate(deadline_date)
    ) {
    return res.status(400).json({
        error: 'A valid deadline date is required'
    });
    }

    // Validate deadline time.
    if (
    hasDeadlineTime &&
    deadline_time !== null &&
    !isValidTime(deadline_time)
    ) {
    return res.status(400).json({
        error: 'A valid deadline time is required'
    });
    }

    const updateTask = db.transaction(() => {
      const existingTask = db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE id = ?
      `).get(taskId);

      if (!existingTask) {
        return null;
      }

      const updates = [];
      const values = [];

      if (hasCompleted) {
        updates.push('completed = ?');
        values.push(Number(completed));
      }

      if (hasTitle) {
        updates.push('title = ?');
        values.push(title.trim());
      }

      if (hasCategory) {
        updates.push('category_id = ?');
        values.push(category_id);
      }

      if (hasScheduledDate) {
        updates.push('scheduled_date = ?');
        values.push(scheduled_date);
      }

      if (hasScheduledTime) {
        updates.push('scheduled_time = ?');
        values.push(scheduled_time);
      }

      if (hasDeadlineDate) {
        updates.push('deadline_date = ?');
        values.push(deadline_date);
      }

      if (hasDeadlineTime) {
        updates.push('deadline_time = ?');
        values.push(deadline_time);
      }

      db.prepare(`
        UPDATE daily_tasks
        SET ${updates.join(', ')}
        WHERE id = ?
      `).run(...values, taskId);

      if (hasCompleted) {
        syncReadingProgress();
        }

        // Automatically reorder timed tasks for this date.
        const currentTasks = db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE task_date = ?
        ORDER BY position ASC, id ASC
        `).all(existingTask.task_date)

        const timedTasks = currentTasks
        .filter(task => task.scheduled_time)
        .sort((a, b) =>
            a.scheduled_time.localeCompare(b.scheduled_time)
        )

        let timedIndex = 0

        const orderedTasks = currentTasks.map(task => {
        if (!task.scheduled_time) {
            return task
        }

        return timedTasks[timedIndex++]
        })

        // Temporarily move positions out of the normal range.
        db.prepare(`
        UPDATE daily_tasks
        SET position = position + ?
        WHERE task_date = ?
        `).run(currentTasks.length * 2 + 1, existingTask.task_date)

        // Assign the new positions.
        const updatePosition = db.prepare(`
        UPDATE daily_tasks
        SET position = ?
        WHERE id = ?
        `)

        orderedTasks.forEach((task, index) => {
        updatePosition.run(index, task.id)
        })

        return db.prepare(`
        SELECT *
        FROM daily_tasks
        WHERE id = ?
        `).get(taskId);
    });

    const updatedTask = updateTask();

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
