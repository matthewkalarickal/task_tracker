
const express = require('express');
const db = require('./database/db');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = Number(process.env.KAIZEN_PORT || 3001);

app.use(express.json());

// Initialize database

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'http://localhost:5173')
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
  res.header('Access-Control-Allow-Headers', 'Content-Type')

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204)
  }

  next()
})

// Register routes
const defaultTasksRouter = require('./routes/defaultTasks');
app.use('/api/default-tasks', defaultTasksRouter);

const readingTrackerRouter = require('./routes/readingTracker');
app.use('/api/reading-tracker', readingTrackerRouter);

const dailyTasksRouter = require('./routes/dailyTasks');
app.use('/api/daily-tasks', dailyTasksRouter);

const categoriesRouter = require('./routes/categories');
app.use('/api/categories', categoriesRouter);

const analyticsRouter = require('./routes/analytics');
app.use('/api/analytics', analyticsRouter);

const appleCalendarRouter = require('./routes/appleCalendar');
app.use('/api/apple-calendar', appleCalendarRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Task Tracker backend is running!'
  });
});

// Serve the production React frontend when the build exists.
const frontendDistPath = process.env.KAIZEN_FRONTEND_PATH ||
  path.join(__dirname, '..', 'dist');

if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));

  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith('/api/')) {
      return next();
    }

    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
}

const server = app.listen(PORT, () => {
  console.log(`Backend running at http://localhost:${PORT}`);
});

// Graceful backend shutdown
let isShuttingDown = false;

function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;
  console.log(`Received ${signal}. Shutting down Kaizen backend...`);

  server.close(() => {
    console.log('HTTP server closed.');

    try {
      if (db.open) {
        db.close();
        console.log('SQLite database connection closed.');
      }
    } catch (error) {
      console.error('Error closing SQLite database:', error);
      process.exitCode = 1;
    }

    console.log('Backend shutdown completed.');
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

server.on('error', error => {
  console.error('Backend server error:', error);
  process.exitCode = 1;

  // Close the database if the HTTP server cannot start.
  if (db.open) {
    db.close();
  }
});
