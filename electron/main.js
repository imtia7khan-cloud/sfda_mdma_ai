const { app, BrowserWindow, dialog, ipcMain } = require('electron')
const { spawn } = require('child_process')
const path = require('path')
const http = require('http')
const fs = require('fs')
const pg = require('./postgresql')

const PORT = 8001
const HOST = '127.0.0.1'
const SERVER_URL = `http://${HOST}:${PORT}`

let mainWindow = null
let serverProcess = null

const ROOT = path.resolve(__dirname, '..')
const isDev = !app.isPackaged

function log(...args) {
  console.log('[electron]', ...args)
}

function findBackendExe() {
  if (isDev) {
    const devExe = path.join(ROOT, 'dist', 'sfda-backend', 'sfda-backend.exe')
    if (fs.existsSync(devExe)) {
      log('Using dev-mode PyInstaller build:', devExe)
      return { exe: devExe, cwd: path.dirname(devExe) }
    }
    log('No PyInstaller build found, falling back to .venv')
    return null
  }
  const bundledExe = path.join(process.resourcesPath, 'backend', 'sfda-backend.exe')
  if (fs.existsSync(bundledExe)) {
    log('Using bundled backend:', bundledExe)
    return { exe: bundledExe, cwd: path.dirname(bundledExe) }
  }
  log('Bundled backend not found at:', bundledExe)
  return null
}

function getStorageRoot() {
  return path.join(app.getPath('documents'), 'SFDA', 'MDMA Applications')
}

async function startServer() {
  try {
    await pg.ensurePostgreSQL()
    await pg.startPostgreSQL()
  } catch (err) {
    log('PostgreSQL setup failed:', err.message)
    throw new Error(`Database setup failed: ${err.message}`)
  }

  return new Promise((resolve, reject) => {
    const backendInfo = findBackendExe()

    const storageRoot = getStorageRoot()
    const env = {
      ...process.env,
      DATABASE_URL: pg.getDatabaseUrl(),
      SYNC_DATABASE_URL: pg.getSyncDatabaseUrl(),
      STORAGE_ROOT: storageRoot,
      SEED_ON_STARTUP: 'true',
      ELECTRON_RUN: '1',
      ELECTRON_PORT: String(PORT),
      ENVIRONMENT: isDev ? 'local' : 'production',
    }

    if (backendInfo) {
      log('Starting backend executable...')
      log(`  Exe:  ${backendInfo.exe}`)
      log(`  CWD:  ${backendInfo.cwd}`)
      log(`  Stor: ${storageRoot}`)

      serverProcess = spawn(backendInfo.exe, [], {
        cwd: backendInfo.cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        env,
      })
    } else {
      const python = path.join(ROOT, '.venv', 'Scripts', 'python.exe')

      if (!fs.existsSync(python)) {
        reject(new Error(
          `Python not found at:\n${python}\n\nRun: python -m venv .venv` +
          '\nThen: pip install -r requirements.txt'
        ))
        return
      }

      log('Starting uvicorn via .venv...')
      log(`  Python: ${python}`)
      log(`  CWD:    ${ROOT}`)
      log(`  Stor:   ${storageRoot}`)

      serverProcess = spawn(python, [
        '-m', 'uvicorn', 'app.main:app',
        '--host', HOST,
        '--port', String(PORT),
        '--reload',
      ], {
        cwd: ROOT,
        stdio: ['ignore', 'pipe', 'pipe'],
        env,
      })
    }

    serverProcess.stdout.on('data', d => process.stdout.write(`[backend] ${d}`))
    serverProcess.stderr.on('data', d => process.stderr.write(`[backend] ${d}`))

    serverProcess.on('error', (err) => {
      log('Failed to start backend:', err.message)
      reject(err)
    })

    serverProcess.on('exit', (code, signal) => {
      log(`Backend exited (code=${code}, signal=${signal})`)
      serverProcess = null
    })

    let attempts = 0
    const maxAttempts = 40
    const check = () => {
      attempts++
      const req = http.get(`${SERVER_URL}/health`, (res) => {
        if (res.statusCode === 200) {
          log('Backend is ready')
          resolve()
        } else if (attempts < maxAttempts) {
          setTimeout(check, 500)
        } else {
          const msg = `Backend started but /health returned ${res.statusCode}`
          log(msg)
          reject(new Error(msg))
        }
      })
      req.on('error', () => {
        if (attempts < maxAttempts) {
          setTimeout(check, 500)
        } else {
          reject(new Error('Backend failed to respond within timeout'))
        }
      })
      req.end()
    }
    setTimeout(check, 1500)
  })
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'SFDA MDMA AI — Compliance Platform',
    icon: path.join(ROOT, 'build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      devTools: isDev,
    },
    show: false,
    backgroundColor: '#0f172a',
  })

  mainWindow.loadURL(SERVER_URL)

  mainWindow.once('ready-to-show', () => {
    mainWindow.show()
    if (isDev) {
      mainWindow.webContents.openDevTools({ mode: 'detach' })
    }
  })

  mainWindow.setMenu(null)

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

function stopServer() {
  if (serverProcess) {
    log('Stopping backend...')
    if (process.platform === 'win32') {
      try {
        spawn('taskkill', ['/PID', String(serverProcess.pid), '/F', '/T'])
      } catch { /* ignore */ }
    } else {
      serverProcess.kill('SIGTERM')
    }
    serverProcess = null
  }
  pg.stopPostgreSQL()
}

ipcMain.handle('select-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  })
  return result.canceled ? null : result.filePaths[0]
})

app.whenReady().then(async () => {
  try {
    await startServer()
    createWindow()
  } catch (err) {
    log('Failed to start:', err.message)
    dialog.showErrorBox(
      'Startup Error',
      `Could not start the Python backend.\n\n${err.message}`
    )
    app.quit()
  }
})

app.on('window-all-closed', () => {
  stopServer()
  if (process.platform !== 'darwin') app.quit()
})

app.on('before-quit', () => {
  stopServer()
})

app.on('activate', () => {
  if (mainWindow === null) createWindow()
})
