# Kaizen – Personal Productivity Dashboard

Kaizen is a full-stack personal productivity and task management application designed to bring daily planning, recurring responsibilities, reading goals, and productivity tracking into one centralized workspace.

Built with **React, Vite, Node.js, Express, Electron, and SQLite**, Kaizen combines an interactive dashboard, calendar-based task management, customizable categories, and a dedicated reading tracker in a streamlined and customizable interface.

The application emphasizes practical organization, persistent data management, and an intuitive user experience, with features such as drag-and-drop task reordering, inline task editing, recurring task generation, and productivity history.

## Features

### Dashboard

- **Daily Task Management:** Create, edit, complete, and delete tasks from a centralized daily dashboard.
- **Drag-and-Drop Reordering:** Reorganize tasks using interactive drag-and-drop controls.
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
- **Drag-and-Drop Reordering:** Rearrange tasks within selected dates.
- **Task Scheduling:** View scheduled dates and times alongside individual tasks.
- **Inline Editing:** Expand task editing panels directly within the calendar task list.
- **Category Management:** Assign and update task categories directly from the calendar.
- **Daily Task Summaries:** Select a date to review its associated tasks and completion status.
- **Reading Task Integration:** Add the next chapter of a tracked book directly from eligible daily tasks.
- **Apple Calendar Integration:** Import and display events from selected macOS calendars.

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
| Desktop Framework | Electron |
| Backend | Node.js, Express |
| Database | SQLite, better-sqlite3 |
| API Communication | REST API, Fetch API |
| Client-Side Preferences | Browser localStorage |
| macOS Calendar Integration | Native Swift helper application |
| Packaging | electron-builder |

## Architecture

Kaizen uses a local client-server architecture packaged as a desktop application through Electron.

### Application Components

**React Frontend**

- Handles application rendering, navigation, and user interactions.
- Manages frontend application state.
- Communicates with the backend through REST API requests.
- Uses localStorage for client-side preferences.

**Electron Main Process**

- Creates and manages the desktop application window.
- Starts and manages the local Express backend.
- Selects appropriate application resource paths for development and production.
- Initializes the user's database when necessary.
- Manages backend shutdown and application lifecycle events.
- Writes backend diagnostics to the application log.

**Express Backend**

- Runs locally on port `3001` by default.
- Provides REST API endpoints for tasks, recurring templates, categories, reading progress, and Apple Calendar integration.
- Handles database operations through better-sqlite3.
- Serves the production React frontend when the built frontend directory is available.
- Exposes `/api/health` for startup readiness checks.

**SQLite Database**

- Stores persistent application data.
- Creates and migrates database tables during initialization.
- Preserves user data independently of the packaged application.

**Native Apple Calendar Helper**

- A macOS Swift application used for Apple Calendar integration.
- Communicates with macOS calendar services.
- Requires appropriate macOS calendar permissions.

### Production Startup Flow

When the installed application launches:

1. Electron creates the application window and displays the startup screen.
2. Electron prepares the user's database directory.
3. If no user database exists, a fresh database is initialized.
4. Electron starts the bundled Node.js runtime and Express backend.
5. The backend initializes SQLite and its database schema.
6. Electron waits for the backend health endpoint to respond.
7. Electron loads the React application through the local backend at `http://localhost:3001`.

The frontend and backend run locally on the user's computer. Kaizen does not require a separately hosted backend server.

## Getting Started

### Prerequisites

- macOS for desktop application development and Apple Calendar integration.
- Node.js and npm.
- Git.
- An ARM64 macOS Node.js runtime for packaging the current Apple Silicon release.

### Clone the Repository

```bash
git clone https://github.com/matthewkalarickal/task_tracker.git
cd task_tracker
```

### Install Dependencies

Install the root project dependencies:

```bash
npm install
```

Install the Express backend dependencies:

```bash
cd server
npm install
cd ..
```

The root and backend dependencies are managed separately through their respective `package.json` and lock files.

### Bundled Node.js Runtime

The packaged Electron application uses a standalone Node.js runtime located at:

```text
runtime/node
```

This executable is intentionally excluded from Git because of its size. It must be supplied separately before building the macOS application.

For the current Apple Silicon release, the executable must be compatible with ARM64 macOS.

The runtime is packaged into the application at:

```text
Contents/Resources/node-runtime/node
```

The repository currently does not include an automated runtime download or installation script.

The current development runtime is Node.js `v26.5.0` for ARM64 macOS.

## Development

Kaizen supports browser-based development and Electron-based development.

### Browser Development

Browser development uses two separate processes.

**Terminal 1 – Start the Express backend**

```bash
node server/server.js
```

The backend runs at:

```text
http://localhost:3001
```

**Terminal 2 – Start the Vite development server**

```bash
npm run dev
```

Vite normally runs at:

```text
http://localhost:5173
```

Open the Vite URL in a browser.

API requests beginning with `/api` are proxied to the Express backend through `vite.config.js`.

The Vite development server provides frontend hot module replacement, allowing changes to React components and styles to appear without manually rebuilding the frontend.

In this workflow, the backend uses the development database at:

```text
server/database/productivity.db
```

The database location can be overridden using the `KAIZEN_DB_PATH` environment variable.

### Electron Development

To run the desktop application locally:

```bash
npm run build
npm run electron
```

This builds the React frontend and launches Electron.

Electron starts the Express backend and loads the built frontend through:

```text
http://localhost:3001
```

Unlike browser development, Electron development uses the database under its Electron `userData` directory.

On its first launch, Electron copies `server/database/productivity.db` into the user data directory if that source database exists and a user database does not already exist.

Existing user data is not overwritten on subsequent launches.

**Important:** `npm run electron` does not automatically start the Vite development server. Rebuild the frontend with `npm run build` before launching Electron when frontend changes need to be reflected.

## Production Build and Distribution

Kaizen uses electron-builder to package the application for macOS.

### Build the React Frontend

```bash
npm run build
```

This generates the production frontend in:

```text
dist/
```

### Build the macOS ARM64 DMG

```bash
npm run dist:mac:arm64
```

This command builds the frontend and packages the application into a macOS DMG.

The distribution process includes:

- Electron application files.
- Production React frontend.
- Express backend.
- Backend dependencies, including better-sqlite3.
- Bundled Node.js runtime.
- Native Apple Calendar helper application.

The generated installer is located in:

```text
release/Kaizen-1.0.5-arm64.dmg
```

The output filename changes when the application version is updated in `package.json`.

### Build Configuration

Electron Builder configuration is maintained in the root `package.json`.

Important settings include:

- Application identifier: `com.kaizen.app`
- Product name: `Kaizen`
- Application icon: `build/icon.icns`
- Packaging target: macOS DMG
- Architecture: ARM64
- Output directory: `release/`
- Application archive: ASAR enabled
- DMG includes an Applications shortcut.

The current distribution is configured without Apple Developer ID signing or notarization. macOS may therefore display a security warning when a user first opens the downloaded application. Users may need to use Finder's right-click **Open** workflow.

The current installer targets Apple Silicon Macs. Intel Mac support would require a separate compatible build and runtime.

### Version Management

Update the `version` field in the root `package.json` before preparing a new release.

For example:

```json
"version": "1.0.5"
```

Keep the root package lockfile synchronized when changing the version.

## Database Storage and Backups

Kaizen uses SQLite to persist application data.

The database is stored separately from the packaged application so that reinstalling or replacing the application does not overwrite existing user data.

### Database Locations

**Browser Development**

When running the Express backend directly with:

```bash
node server/server.js
```

the database defaults to:

```text
server/database/productivity.db
```

This can be overridden using the `KAIZEN_DB_PATH` environment variable.

**Electron Development**

When running:

```bash
npm run electron
```

the database is stored in Electron's user data directory:

```text
~/Library/Application Support/Kaizen/database/productivity.db
```

If no database exists there on the first launch, Electron copies the development database into this location.

**Installed macOS Application**

The installed application stores its database at:

```text
~/Library/Application Support/Kaizen/database/productivity.db
```

This location is outside the `.app` bundle and the DMG installer.

### Application Logs

The Electron application writes backend logs to:

```text
~/Library/Application Support/Kaizen/logs/backend.log
```

These logs contain startup information, backend output, database initialization messages, and diagnostic errors.

They are useful when investigating startup failures or unexpected backend shutdowns.

### Backing Up User Data

The SQLite database contains the user's persistent Kaizen data, including:

- Daily tasks and completion states.
- Recurring task templates.
- Task categories.
- Reading progress and finished books.
- Apple Calendar event information and completion states.

To back up an installed user's data:

1. Quit Kaizen completely.
2. Open Finder.
3. Press `Command + Shift + G`.
4. Navigate to:

```text
~/Library/Application Support/Kaizen/
```

5. Copy the `database` folder to a safe backup location.

For a complete application-data backup, also copy the `logs` folder if diagnostic history is needed.

**Important:** Quit Kaizen before copying the SQLite database to ensure that database changes have been written and the backup is consistent.

### Restoring a Backup

1. Quit Kaizen completely.
2. Open:

```text
~/Library/Application Support/Kaizen/
```

3. Preserve a copy of the existing database folder before replacing anything.
4. Restore the backed-up `productivity.db` file into:

```text
~/Library/Application Support/Kaizen/database/
```

5. Launch Kaizen and verify that tasks, reading progress, and other records are present.

Restoring a database replaces the current application data with the backed-up version. Any changes made after that backup will not be included.

### Database Safety

- The packaged application does not store the active user database inside its application bundle.
- Existing user databases are not overwritten during normal application startup.
- The database schema is initialized and migrated by the backend.
- Keep regular backups before replacing the database or performing manual database maintenance.
- Do not commit personal database files to the Git repository.

## Repository Structure

The primary project directories are organized as follows:

```text
task-tracker/
├── electron/
│   └── main.cjs
├── server/
│   ├── database/
│   │   └── db.js
│   ├── routes/
│   ├── apple-calendar/
│   ├── package.json
│   ├── package-lock.json
│   └── server.js
├── src/
│   ├── App.jsx
│   ├── App.css
│   └── ...
├── build/
│   └── icon.icns
├── runtime/
│   └── node
├── dist/
├── release/
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

Some directories are generated locally and are intentionally excluded from Git:

| Directory/File | Purpose |
|---|---|
| `node_modules/` | Installed root dependencies |
| `server/node_modules/` | Installed backend dependencies |
| `runtime/` | Bundled Node.js runtime |
| `dist/` | Production frontend build |
| `release/` | Packaged application installers |
| `server/database/*.db` | Local SQLite database files |
| `.env` | Local environment configuration |
| `*.log` | Application and development logs |

The Apple Calendar native helper application is tracked in the repository.

## Development Goals

Kaizen serves as a practical exploration of full-stack and desktop application development, focusing on:

- Component-based frontend architecture.
- REST API development and integration.
- Relational database design and persistence.
- Asynchronous state management.
- Interactive drag-and-drop functionality.
- Recurring task generation and synchronization.
- Calendar-based scheduling and task organization.
- Electron application lifecycle management.
- Native macOS integration.
- Productivity data management and visualization.

## Future Development

Planned areas of development include:

- **Calendar Integration:** Deeper integration with external calendar services.
- **AI-Assisted Productivity:** Intelligent task planning, scheduling recommendations, and productivity insights.
- **Advanced Analytics:** More detailed productivity trends and historical reporting.
- **Additional Organization Tools:** Expanded task filtering, prioritization, and planning capabilities.

---

**Kaizen** – Continuous improvement, one task at a time.