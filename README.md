# React Task Tracker

A personal productivity and task management application built with React, Vite, Node.js, Express, and SQLite. The application allows users to manage daily checklists, create recurring tasks, organize tasks through a calendar, and track productivity over time.

## Features

- **Daily Dashboard:** View, add, complete, and delete tasks on today's checklist.
- **Recurring Tasks:** Create and manage recurring task templates that automatically populate daily checklists.
- **Automatic Task Synchronization:** Synchronizes newly created recurring tasks with today's and future checklists while preserving existing tasks and completion statuses.
- **Calendar:** View tasks by date using monthly and weekly calendar views.
- **Calendar Task Management:** Add, complete, and delete tasks for individual calendar dates.
- **Task History:** Review previous checklists and track completed and incomplete tasks.
- **Task Statistics:** View task completion summaries across calendar dates.
- **Settings:** Customize workspace preferences, including the workspace name and first day of the week.
- **Data Persistence:** Stores tasks and checklist information in a SQLite database and saves user preferences using local storage.
- **Error Handling:** Implements loading indicators and error messages for API requests.

## Technologies

- React
- JavaScript (ES6+)
- Vite
- Node.js
- Express.js
- SQLite
- better-sqlite3
- HTML/CSS
- REST APIs
- Fetch API
- Local Storage

## Functionality Tests

The following functionality has been manually tested:

- [x] Add, complete, and delete daily tasks.
- [x] Create and remove recurring task templates.
- [x] Automatically populate today's checklist with recurring tasks.
- [x] Synchronize newly added recurring tasks with today's checklist.
- [x] Populate previously initialized future checklists with missing recurring tasks.
- [x] Preserve existing tasks and completion statuses during synchronization.
- [x] Leave past checklists unchanged.
- [x] Add, complete, and delete tasks on selected calendar dates.
- [x] Navigate between calendar months and weeks.
- [x] Select calendar dates and view their associated checklists.
- [x] View task completion summaries across calendar dates.
- [x] Persist workspace and calendar preferences using local storage.
- [x] Persist task and checklist data using SQLite.