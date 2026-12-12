# Kaizen – Personal Productivity Dashboard

A personal productivity and task management application built with React, Vite, Node.js, Express, and SQLite. Kaizen provides a centralized personal workspace for managing daily tasks, building consistent habits, organizing schedules, tracking reading progress, and monitoring productivity over time.

## Features

### Daily Dashboard
- View, add, edit, complete, and delete tasks on daily checklists.
- Monitor daily productivity through task completion statistics and progress indicators.
- Reorder tasks using drag-and-drop functionality.
- Automatically synchronize task ordering between the Dashboard and Calendar for the same date.

### Recurring Task Management
- Create, edit, and remove recurring task templates.
- Automatically populate daily checklists with recurring tasks.
- Synchronize newly created recurring tasks with today's and future checklists.
- Preserve existing tasks and completion statuses during synchronization.
- Leave past checklists unchanged when recurring tasks are modified.

### Calendar
- View tasks by date using monthly and weekly calendar views.
- Navigate between calendar months and weeks.
- Select individual dates to view and manage their associated checklists.
- Add, edit, complete, delete, and reorder tasks for individual dates.
- View daily task completion indicators directly within the calendar.

### Reading Tracker
- Track a currently active book and monitor reading progress by chapter.
- View reading progress through percentage-based progress indicators.
- Update reading progress as chapters are completed.
- Archive completed books into reading history.
- Start tracking new books.
- Manually add previously completed books to reading history.
- Review previously finished books.

### Productivity History
- Review daily task completion over the previous 30 days.
- Monitor completion rates and overall productivity statistics.
- Track active days and total completed tasks.
- Review historical daily checklists and completion progress.

### Settings
- Customize workspace preferences, including the workspace name.
- Configure the default calendar view.
- Choose the first day of the week.
- View local database connection status.

### User Interface
- Dark-themed interface with a consistent visual design.
- Custom Kaizen branding featuring an Omega (Ω) and Pi (π) logo.
- Violet and mint accent colors.
- Responsive layouts for different screen sizes.
- Sidebar navigation across the application's main features.

### Data Persistence and Backend
- Store tasks, recurring task templates, reading progress, and historical records in SQLite.
- Use Express.js REST API endpoints to manage application data.
- Persist workspace and calendar preferences using browser local storage.
- Implement error handling and loading states for API requests.

## Technologies

**Frontend**
- React
- JavaScript (ES6+)
- Vite
- HTML5
- CSS3
- Fetch API
- Browser Local Storage

**Backend**
- Node.js
- Express.js
- SQLite
- better-sqlite3
- REST APIs

**Development Tools**
- Git
- GitHub
- npm

## Project Structure

```text
task-tracker/
├── public/
│   └── kaizen-logo.svg
├── server/
│   ├── database/
│   │   └── db.js
│   ├── routes/
│   │   ├── dailyTasks.js
│   │   └── readingTracker.js
│   └── server.js
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── ...
├── package.json
└── README.md
```

## Running Locally

### Prerequisites
- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone <repository-url>
cd task-tracker
```

Install frontend dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd server
npm install
```

### Start the Application

Start the Express backend from the `server` directory:

```bash
node server.js
```

In a separate terminal, return to the project root and start the Vite development server:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## Functionality Tests

The following functionality has been manually tested:

### Daily Tasks and Recurring Tasks
- [x] Add, complete, and delete daily tasks.
- [x] Create and remove recurring task templates.
- [x] Automatically populate today's checklist with recurring tasks.
- [x] Synchronize newly added recurring tasks with today's checklist.
- [x] Populate previously initialized future checklists with missing recurring tasks.
- [x] Preserve existing tasks and completion statuses during synchronization.
- [x] Leave past checklists unchanged.

### Calendar
- [x] Add, complete, and delete tasks on selected calendar dates.
- [x] Navigate between calendar months and weeks.
- [x] Select calendar dates and view their associated checklists.
- [x] Reorder tasks using drag-and-drop.
- [x] Synchronize today's task ordering between Calendar and Dashboard.
- [x] Persist task ordering after refreshing the application.
- [x] Preserve historical task ordering when modifying past checklists.

### Productivity and Preferences
- [x] View task completion summaries across calendar dates.
- [x] Persist workspace and calendar preferences using local storage.
- [x] Persist task and checklist data using SQLite.

## Future Enhancements

- Apple Calendar integration.
- Additional productivity analytics and visualizations.
- Further UI and usability improvements.