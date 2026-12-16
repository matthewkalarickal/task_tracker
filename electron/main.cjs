
const { app, BrowserWindow, dialog } = require('electron')
const { spawn } = require('child_process')
const path = require('path')
const fs = require('fs')

app.setName('Kaizen')

let mainWindow = null
let backendProcess = null

const projectPath = path.join(__dirname, '..')
const isPackaged = app.isPackaged

// Resolve application resources for development versus production.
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

// Database location.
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

function prepareDatabase() {
  fs.mkdirSync(databaseDirectory, { recursive: true })

  // Only migrate the development database on the first launch.
  // Never overwrite an existing Application Support database.
  if (!fs.existsSync(databaseDestination)) {
    if (!isPackaged && fs.existsSync(databaseSource)) {
      fs.copyFileSync(databaseSource, databaseDestination)
    }
  }
}

function startBackend() {
  const serverEntry = path.join(serverPath, 'server.js')

  backendProcess = spawn(
    nodeExecutable,
    [serverEntry],
    {
      cwd: serverPath,
      stdio: 'inherit',
      env: {
        ...process.env,
        KAIZEN_DB_PATH: databaseDestination,
        KAIZEN_FRONTEND_PATH: frontendPath,
        KAIZEN_CALENDAR_APP_PATH: calendarAppPath,
      },
    }
  )

  backendProcess.on('error', (error) => {
    console.error('Failed to start Kaizen backend:', error)
  })
}

async function waitForService(url, name) {
  const timeout = Date.now() + 30000

  while (Date.now() < timeout) {
    if (backendProcess && backendProcess.exitCode !== null) {
      throw new Error(`${name} exited before it became ready.`)
    }

    try {
      const response = await fetch(url)
      if (response.ok) return
    } catch {
      // Service is not ready yet.
    }

    await new Promise(resolve => setTimeout(resolve, 300))
  }

  throw new Error(`${name} did not start in time.`)
}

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

  await mainWindow.loadURL('http://localhost:3001')

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function stopProcesses() {
  if (backendProcess) {
    backendProcess.kill('SIGTERM')
    backendProcess = null
  }
}

app.whenReady().then(async () => {
  try {
    prepareDatabase()

    startBackend()

    await waitForService('http://localhost:3001/api/health', 'Backend')

    await createWindow()
  } catch (error) {
    dialog.showErrorBox('Kaizen startup error', error.message)
    app.quit()
  }
})

app.on('before-quit', stopProcesses)

app.on('window-all-closed', () => {
  app.quit()
})
