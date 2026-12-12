# Kaizen – Personal Productivity Dashboard

Kaizen is a personal productivity and task management application built with React, Vite, Node.js, Express, and SQLite. It provides a centralized workspace for managing daily tasks, organizing recurring responsibilities, tracking reading progress, and reviewing productivity over time.

The application features a customizable interface, interactive calendar, drag-and-drop task organization, and persistent local data storage.

## Features

### Dashboard
- **Daily Task Management:** Create, edit, complete, and delete daily tasks.
- **Drag-and-Drop Reordering:** Reorganize tasks by dragging them into your preferred order.
- **Task Categories:** Assign categories to tasks using customizable names, icons, and colors.
- **Category Assignment:** Change task categories directly from the Dashboard.
- **Recurring Task Integration:** Automatically generate daily tasks from recurring task templates.
- **Progress Tracking:** View daily completion progress and task statistics.
- **Task Organization:** Keep daily responsibilities organized in a centralized dashboard.

### Calendar
- **Calendar Views:** Navigate tasks using monthly and weekly calendar views.
- **Date-Based Tasks:** View, create, edit, complete, and delete tasks associated with specific dates.
- **Task Reordering:** Organize tasks within calendar dates using drag-and-drop.
- **Category Management:** Assign and update task categories directly from the Calendar.
- **Daily Summaries:** Review the tasks associated with a selected date.

### Recurring Tasks
- **Task Templates:** Create reusable tasks that automatically populate daily checklists.
- **Category Inheritance:** New daily tasks inherit the category assigned to their recurring template.
- **Template Management:** Edit, delete, and organize recurring tasks.
- **Persistent Synchronization:** Existing daily tasks retain their completion status and category assignments when recurring templates are changed.
- **Historical Preservation:** Previously generated checklists remain unchanged when recurring templates are updated.

### Category Management
- Create, edit, and delete custom categories.
- Customize category names, icons, and colors.
- Assign categories to both recurring and daily tasks.
- Update category assignments directly from task lists.
- Automatically remove category assignments when a category is deleted.

### Reading Tracker
- Track books currently being read and books that have been finished.
- Monitor reading progress and chapter completion.
- Organize reading activity in a dedicated workspace.
- Integrate reading progress with task management.

### History and Statistics
- Review historical task activity.
- Track completed and incomplete tasks.
- View productivity statistics over time.
- Review recent productivity through historical summaries.

### Settings and Customization
- Customize the application's appearance.
- Switch between light and dark themes.
- Personalize primary and secondary accent colors.
- Configure workspace and calendar preferences.
- Persist user preferences across sessions.

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | CSS |
| Icons | Lucide React |
| Backend | Node.js, Express |
| Database | SQLite, better-sqlite3 |
| API Communication | REST API, Fetch API |
| Preferences | Browser localStorage |

## Architecture

Kaizen uses a client-server architecture.

- **React frontend:** Handles application state, user interactions, navigation, and interface rendering.
- **Express backend:** Provides REST API endpoints for task management, categories, reading progress, and historical data.
- **SQLite database:** Persists tasks, recurring templates, categories, and reading tracker data.
- **localStorage:** Stores client-side preferences such as theme and appearance settings.

The frontend communicates with the backend through HTTP requests, while SQLite provides persistent application data.

## Getting Started

### Prerequisites
- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone <YOUR_REPOSITORY_URL>
cd task-tracker
```

Install dependencies:

```bash
npm install
```

Start the frontend and backend using the development scripts configured in the project.

> The application requires both the React development server and Express backend to be running.

## Project Goals

Kaizen is designed to provide a streamlined, customizable productivity workspace while exploring practical full-stack development concepts, including:

- Component-based frontend development.
- REST API design and integration.
- Relational database design and persistence.
- Asynchronous state management.
- Drag-and-drop interactions.
- Recurring task generation and synchronization.
- Responsive interface design.
- Data organization and productivity tracking.

## Future Development

Potential future enhancements include:
- Deeper calendar integrations.
- Advanced productivity analytics.
- Additional task organization and filtering.
- AI-assisted task planning and productivity insights.

---

**Kaizen** – Continuous improvement, one task at a time.