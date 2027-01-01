
const { app, BrowserWindow, dialog } = require('electron')
const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

app.setName('Kaizen')

let mainWindow = null
let backendProcess = null
let isQuitting = false
let allowQuit = false
let startupComplete = false

const projectPath = path.join(__dirname, '..')
const isPackaged = app.isPackaged

// =========================================
// RESOURCE PATHS
// =========================================

const serverPath = isPackaged
  ? path.join(process.resourcesPath, 'server')
  : path.join(projectPath, 'server')

const frontendPath = isPackaged
  ? path.join(process.resourcesPath, 'dist')
  : path.join(projectPath, 'dist')

const nodeExecutable = isPackaged
  ? path.join(process.resourcesPath, 'node-runtime', 'node')
  : (process.env.npm_node_execpath || 'node')

const calendarAppPath = isPackaged
  ? path.join(process.resourcesPath, 'KaizenCalendarNative.app')
  : path.join(serverPath, 'apple-calendar', 'KaizenCalendarNative.app')

// =========================================
// DATABASE PATHS
// =========================================

const databaseSource = path.join(
  serverPath,
  'database',
  'productivity.db'
)

const databaseDirectory = path.join(
  app.getPath('userData'),
  'database'
)

const databaseDestination = path.join(
  databaseDirectory,
  'productivity.db'
)

// =========================================
// LOGGING
// =========================================

const logDirectory = path.join(
  app.getPath('userData'),
  'logs'
)

const backendLogPath = path.join(
  logDirectory,
  'backend.log'
)

function log(message) {
  const timestamp = new Date().toISOString()
  const entry = `[${timestamp}] ${message}\n`

  console.log(entry.trim())

  try {
    fs.mkdirSync(logDirectory, { recursive: true })
    fs.appendFileSync(backendLogPath, entry)
  } catch (error) {
    console.error('Unable to write application log:', error)
  }
}

// =========================================
// DATABASE INITIALIZATION
// =========================================

function prepareDatabase() {
  fs.mkdirSync(databaseDirectory, { recursive: true })

  // Import development data only on the first
  // launch of an unpackaged development application.
  // Never overwrite an existing user database.
  if (!fs.existsSync(databaseDestination)) {
    if (!isPackaged && fs.existsSync(databaseSource)) {
      fs.copyFileSync(databaseSource, databaseDestination)

      log('Imported development database.')
    } else {
      log('No existing database found. A fresh database will be initialized.')
    }
  }

  log(`Database location: ${databaseDestination}`)
}

// =========================================
// BACKEND STARTUP
// =========================================

function startBackend() {
  const serverEntry = path.join(serverPath, 'server.js')

  // Validate the bundled Node executable in production.
  // In development, allow spawn() to resolve Node through PATH.
  if (isPackaged && !fs.existsSync(nodeExecutable)) {
    throw new Error(
      `Bundled Node runtime not found:\n${nodeExecutable}`
    )
  }

  if (!fs.existsSync(serverEntry)) {
    throw new Error(
      `Backend entry point not found:\n${serverEntry}`
    )
  }

  log('Starting Kaizen backend...')
  log(`Node executable: ${nodeExecutable}`)
  log(`Backend entry: ${serverEntry}`)

  backendProcess = spawn(
    nodeExecutable,
    [serverEntry],
    {
      cwd: serverPath,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        KAIZEN_DB_PATH: databaseDestination,
        KAIZEN_FRONTEND_PATH: frontendPath,
        KAIZEN_CALENDAR_APP_PATH: calendarAppPath,
        KAIZEN_PORT: '3001',
      },
    }
  )

  const child = backendProcess

  child.stdout.on('data', (data) => {
    log(`[Backend] ${data.toString().trimEnd()}`)
  })

  child.stderr.on('data', (data) => {
    log(`[Backend Error] ${data.toString().trimEnd()}`)
  })

  child.on('error', (error) => {
    log(`Backend process error: ${error.message}`)
  })

  child.on('exit', (code, signal) => {
    log(
      `Backend exited. Exit code: ${code}, Signal: ${signal}`
    )

    if (backendProcess === child) {
      backendProcess = null
    }

    // Unexpected termination after successful startup.
    if (startupComplete && !isQuitting) {
      const reason = code !== null
        ? `Exit code: ${code}`
        : `Terminated by signal: ${signal}`

      dialog.showErrorBox(
        'Kaizen backend stopped unexpectedly',
        `The Kaizen backend has stopped running.\n\n${reason}\n\nYou can find diagnostic information at:\n${backendLogPath}`
      )

      app.quit()
    }
  })

  // Wait until the operating system confirms
  // that the child process was successfully spawned.
  return new Promise((resolve, reject) => {
    child.once('spawn', () => {
      log(`Backend process started. PID: ${child.pid}`)
      resolve(child)
    })

    child.once('error', (error) => {
      reject(
        new Error(
          `Unable to start the Kaizen backend:\n${error.message}`
        )
      )
    })
  })
}

// =========================================
// BACKEND READINESS
// =========================================

async function waitForService(url, name) {
  const timeout = Date.now() + 30000

  while (Date.now() < timeout) {
    if (
      !backendProcess ||
      backendProcess.exitCode !== null ||
      backendProcess.signalCode !== null
    ) {
      throw new Error(
        `${name} stopped before becoming ready.\n\nCheck the backend log for details:\n${backendLogPath}`
      )
    }

    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(1500),
      })

      if (response.ok) {
        log(`${name} is ready.`)
        return
      }
    } catch {
      // Backend is not ready yet.
    }

    await new Promise(resolve => setTimeout(resolve, 300))
  }

  throw new Error(
    `${name} did not start within 30 seconds.\n\nCheck the backend log for details:\n${backendLogPath}`
  )
}

// =========================================
// WINDOW CREATION
// =========================================

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 950,
    minWidth: 1000,
    minHeight: 700,
    title: 'Kaizen',
    backgroundColor: '#09090F',

    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Display a lightweight branded startup screen while the bundled backend
  // initializes. This gives users immediate feedback instead of a blank window.
  const splashHtml = `<!doctype html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>Kaizen</title>
      <style>
        * { box-sizing: border-box; }
        body { margin: 0; min-height: 100vh; display: grid; place-items: center;
          background: #09090F; color: #F4F3FA; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
        main { text-align: center; padding: 32px; }
        .mark { width: 54px; height: 54px; margin: 0 auto 20px; display: grid; place-items: center;
          border-radius: 17px; background: #9683EC; color: #09090F; font-size: 28px; font-weight: 750; }
        h1 { margin: 0; font-size: 25px; letter-spacing: -0.8px; font-weight: 650; }
        p { margin: 12px 0 0; color: #A09FB2; font-size: 13px; }
        .spinner { width: 20px; height: 20px; margin: 26px auto 0; border: 2px solid #2B2B3A;
          border-top-color: #9683EC; border-radius: 50%; animation: spin .8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      </style>
    </head>
    <body><main><div class="mark">K</div><h1>Kaizen</h1>
      <p id="startup-status">Preparing your workspace…</p><div class="spinner"></div>
    </main></body>
  </html>`

  await mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHtml)}`)
}

function updateStartupStatus(message) {
  if (!mainWindow || mainWindow.isDestroyed()) return
  const safeMessage = JSON.stringify(message)
  mainWindow.webContents.executeJavaScript(
    `document.getElementById('startup-status').textContent = ${safeMessage}`
  ).catch(() => {})
}

async function loadApplication() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  await mainWindow.loadURL('http://localhost:3001')
}

// =========================================
// BACKEND SHUTDOWN
// =========================================

function waitForExit(child, timeoutMs) {
  if (child.exitCode !== null || child.signalCode !== null) {
    return Promise.resolve(true)
  }

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.removeListener('exit', onExit)
      resolve(false)
    }, timeoutMs)

    function onExit() {
      clearTimeout(timer)
      resolve(true)
    }

    child.once('exit', onExit)
  })
}

async function stopBackend() {
  const child = backendProcess

  if (!child) return

  log('Stopping Kaizen backend...')

  try {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM')

      const exitedGracefully = await waitForExit(child, 5000)

      if (!exitedGracefully) {
        log('Backend did not stop in time. Sending SIGKILL.')

        child.kill('SIGKILL')

        await waitForExit(child, 2000)
      }
    }
  } catch (error) {
    log(`Error stopping backend: ${error.message}`)
  }

  if (backendProcess === child) {
    backendProcess = null
  }

  log('Backend shutdown completed.')
}

// =========================================
// APPLICATION STARTUP
// =========================================

app.whenReady().then(async () => {
  try {
    log('Kaizen starting...')
    log(`Packaged application: ${isPackaged}`)

    await createWindow()
    updateStartupStatus('Preparing your workspace…')

    prepareDatabase()

    updateStartupStatus('Starting local services…')
    await startBackend()

    updateStartupStatus('Connecting to your workspace…')
    await waitForService(
      'http://localhost:3001/api/health',
      'Backend'
    )

    updateStartupStatus('Opening Kaizen…')
    await loadApplication()

    startupComplete = true

    log('Kaizen startup completed successfully.')
  } catch (error) {
    log(`Startup failed: ${error.stack || error.message}`)

    dialog.showErrorBox(
      'Kaizen startup error',
      `${error.message}\n\nDiagnostic log:\n${backendLogPath}`
    )

    app.quit()
  }
})

// =========================================
// APPLICATION SHUTDOWN
// =========================================

app.on('before-quit', (event) => {
  if (allowQuit) return

  event.preventDefault()

  if (isQuitting) return

  isQuitting = true

  stopBackend().finally(() => {
    allowQuit = true
    app.quit()
  })
})

app.on('window-all-closed', () => {
  app.quit()
})
