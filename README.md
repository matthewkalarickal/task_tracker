# Kaizen – Personal Productivity Dashboard

Kaizen is a full-stack personal productivity and task management application designed to bring daily planning, recurring responsibilities, reading goals, and productivity tracking into one centralized workspace.

Built with **React, Vite, Node.js, Express, and SQLite**, Kaizen combines an interactive dashboard, calendar-based task management, customizable categories, and a dedicated reading tracker in a streamlined and customizable interface.

The application emphasizes practical organization, persistent data management, and an intuitive user experience, with features such as drag-and-drop task reordering, inline task editing, recurring task generation, and productivity history.

## Features

### Dashboard

- **Daily Task Management:** Create, edit, complete, and delete tasks from a centralized daily dashboard.
- **Drag-and-Drop Reordering:** Reorganize tasks using interactive drag-and-drop controls with dynamic insertion feedback.
- **Expandable Task Editing:** Edit task titles, scheduled dates, and times through an inline editing panel.
- **Task Action Menus:** Access editing and deletion through a compact three-dot menu.
- **Task Scheduling:** Assign dates and times to individual tasks.
- **Task Categories:** Organize tasks with customizable categories, icons, and colors.
- **Recurring Task Integration:** Automatically populate daily checklists using recurring task templates.
- **Progress Tracking:** Monitor daily completion progress and productivity statistics.
- **Dashboard Customization:** Organize dashboard sections and adjust the workspace layout.

### Calendar

- **Interactive Calendar:** Navigate between dates using monthly and weekly calendar views.
- **Date-Based Task Management:** Create, edit, complete, and delete tasks associated with individual calendar dates.
- **Drag-and-Drop Reordering:** Rearrange tasks within selected dates using dynamic insertion points.
- **Task Scheduling:** View scheduled dates and times alongside individual tasks.
- **Inline Editing:** Expand task editing panels directly within the calendar task list.
- **Category Management:** Assign and update task categories without leaving the calendar.
- **Daily Task Summaries:** Select a date to review its associated tasks and completion status.
- **Reading Task Integration:** Add the next chapter of a tracked book directly from eligible daily tasks.

### Recurring Tasks

- **Reusable Task Templates:** Create recurring tasks that automatically populate daily checklists.
- **Category Inheritance:** Newly generated daily tasks inherit the category assigned to their recurring template.
- **Template Management:** Create, edit, delete, and organize recurring task templates.
- **Persistent Synchronization:** Maintain existing daily task completion states and category assignments when recurring templates are updated.
- **Historical Preservation:** Preserve previously generated daily checklists when recurring templates change.

### Category Management

- Create, edit, and delete custom task categories.
- Customize category names, icons, and colors.
- Assign categories to recurring and daily tasks.
- Update category assignments directly from task lists.
- Automatically remove category assignments when a category is deleted.

### Reading Tracker

- Track books currently being read and books that have been completed.
- Monitor chapter-level reading progress.
- Organize reading activity in a dedicated workspace.
- Integrate reading progress with daily task management.
- Generate follow-up reading tasks to maintain progress through a book.
- Maintain a history of completed books.

### History and Productivity Statistics

- Review historical task activity and completion records.
- Track completed and incomplete tasks over time.
- Monitor productivity through historical summaries and statistics.
- Review previous daily checklists and task activity.

### Settings and Customization

- Switch between light and dark themes.
- Customize application accent colors.
- Personalize the application's appearance and interface.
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
| Client-Side Preferences | Browser localStorage |

## Architecture

Kaizen follows a client-server architecture with a React frontend, Express backend, and SQLite database.

- **React Frontend:** Manages application state, navigation, user interactions, and interface rendering.
- **Express Backend:** Provides REST API endpoints for task management, recurring templates, categories, reading progress, and historical data.
- **SQLite Database:** Provides persistent storage for application data, including tasks, recurring templates, categories, and reading activity.
- **localStorage:** Stores client-side preferences, including theme and appearance settings.

The frontend communicates with the backend through HTTP requests. The backend handles application data operations and interacts with SQLite to maintain persistent records.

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

The application requires both the React development server and Express backend to be running.

> Database initialization and configuration are handled by the backend application.

## Development Goals

Kaizen serves as a practical exploration of full-stack application development, focusing on:

- Component-based frontend architecture.
- REST API development and integration.
- Relational database design and persistence.
- Asynchronous state management.
- Interactive drag-and-drop functionality.
- Recurring task generation and synchronization.
- Calendar-based scheduling and task organization.
- Reusable UI components and design systems.
- Responsive interface design.
- Productivity data management and visualization.

## Future Development

Planned areas of development include:

- **Calendar Integration:** Deeper integration with external calendar services.
- **AI-Assisted Productivity:** Intelligent task planning, scheduling recommendations, and productivity insights.
- **Advanced Analytics:** More detailed productivity trends and historical reporting.
- **Additional Organization Tools:** Expanded task filtering, prioritization, and planning capabilities.

---

**Kaizen** – Continuous improvement, one task at a time.