const { app } = require('electron')
const { spawn, execSync } = require('child_process')
const path = require('path')
const fs = require('fs')
const https = require('https')
const extractZip = require('extract-zip')

const PG_VERSION = '17.4'
const PG_DOWNLOAD_URL = `https://get.enterprisedb.com/postgresql/postgresql-${PG_VERSION}-1-windows-x64-binaries.zip`
const PG_USER = 'sfda'
const PG_PASSWORD = 'sfda_password'
const PG_DATABASE = 'sfda_mdma'
const PG_PORT = 5433

let pgProcess = null

function pgDir() {
  const base = app.isPackaged ? app.getPath('userData') : path.resolve(__dirname, '..')
  return path.join(base, 'pgdata')
}

function pgDataDir() {
  return path.join(pgDir(), 'data')
}

function pgBinDir() {
  return path.join(pgDir(), 'pgsql', 'bin')
}

function pgLogFile() {
  return path.join(pgDir(), 'pg.log')
}

function pgReadyFile() {
  return path.join(pgDir(), '.pg_ready')
}

function log(...args) {
  console.log('[pg]', ...args)
}

function isReady() {
  return fs.existsSync(pgReadyFile())
}

function markReady() {
  fs.writeFileSync(pgReadyFile(), Date.now().toString())
}

async function downloadFile(url, dest, retries = 2) {
  log('Downloading PostgreSQL portable...')
  const file = fs.createWriteStream(dest)
  let receivedBytes = 0

  return new Promise((resolve, reject) => {
    const cleanup = () => {
      try { file.close() } catch { }
    }

    const req = https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        cleanup()
        try { fs.unlinkSync(dest) } catch { }
        log('Following redirect to', res.headers.location)
        const location = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).href
        return downloadFile(location, dest, retries).then(resolve).catch(reject)
      }
      if (res.statusCode !== 200) {
        cleanup()
        try { fs.unlinkSync(dest) } catch { }
        return reject(new Error(`HTTP ${res.statusCode}`))
      }

      const total = parseInt(res.headers['content-length'], 10) || 0

      res.on('data', (chunk) => {
        receivedBytes += chunk.length
        file.write(chunk)
      })

      res.on('error', (err) => {
        cleanup()
        try { fs.unlinkSync(dest) } catch { }
        reject(new Error(`Connection error: ${err.message}`))
      })

      res.on('end', () => {
        file.end()
        if (total && receivedBytes < total) {
          cleanup()
          try { fs.unlinkSync(dest) } catch { }
          reject(new Error(`Incomplete download: ${receivedBytes}/${total} bytes`))
          return
        }
        file.on('finish', () => {
          log('Download complete:', dest, `(${receivedBytes} bytes)`)
          resolve()
        })
        file.on('error', (err) => {
          cleanup()
          try { fs.unlinkSync(dest) } catch { }
          reject(err)
        })
      })
    })

    req.on('error', (err) => {
      cleanup()
      try { fs.unlinkSync(dest) } catch { }
      reject(new Error(`Request failed: ${err.message}`))
    })

    req.setTimeout(60000, () => {
      req.destroy()
      cleanup()
      try { fs.unlinkSync(dest) } catch { }
      reject(new Error('Download timed out after 60s'))
    })
  }).catch(async (err) => {
    if (retries > 0) {
      log('Download failed, retrying...', err.message)
      return downloadFile(url, dest, retries - 1)
    }
    throw err
  })
}

function isValidZip(filePath) {
  try {
    const fd = fs.openSync(filePath, 'r')
    const buf = Buffer.alloc(4)
    fs.readSync(fd, buf, 0, 4, 0)
    fs.closeSync(fd)
    return buf[0] === 0x50 && buf[1] === 0x4B && buf[2] === 0x03 && buf[3] === 0x04
  } catch {
    return false
  }
}

async function ensurePostgreSQL() {
  if (isReady()) {
    log('PostgreSQL already set up')
    return true
  }

  fs.mkdirSync(pgDir(), { recursive: true })

  const zipPath = path.join(pgDir(), 'postgresql.zip')

  if (fs.existsSync(zipPath)) {
    if (!isValidZip(zipPath)) {
      log('Cached ZIP is corrupt, re-downloading...')
      fs.unlinkSync(zipPath)
    }
  }

  if (!fs.existsSync(zipPath)) {
    try {
      await downloadFile(PG_DOWNLOAD_URL, zipPath)
      if (!isValidZip(zipPath)) {
        fs.unlinkSync(zipPath)
        throw new Error('Downloaded file is not a valid ZIP archive')
      }
    } catch (err) {
      log('Download failed:', err.message)
      if (fs.existsSync(zipPath)) {
        try { fs.unlinkSync(zipPath) } catch { }
      }
      throw new Error(`Failed to download PostgreSQL: ${err.message}\n\nPlease check your internet connection and try again.`)
    }
  }

  log('Extracting PostgreSQL...')
  try {
    await extractZip(zipPath, { dir: pgDir() })
  } catch (err) {
    log('Extraction failed:', err.message)
    try { fs.unlinkSync(zipPath) } catch { }
    throw new Error(`Failed to extract PostgreSQL: ${err.message}`)
  }
  log('Extraction complete')

  const binDir = pgBinDir()
  if (!fs.existsSync(binDir)) {
    const entries = fs.readdirSync(pgDir()).filter(e => e.startsWith('pgsql'))
    if (entries.length === 0) {
      throw new Error('PostgreSQL archive did not contain pgsql directory')
    }
    if (entries[0] !== 'pgsql') {
      const src = path.join(pgDir(), entries[0], 'pgsql')
      const dst = path.join(pgDir(), 'pgsql')
      if (fs.existsSync(src)) {
        fs.renameSync(src, dst)
      }
    }
  }

  if (!fs.existsSync(pgBinDir())) {
    throw new Error(`PostgreSQL binaries not found at ${pgBinDir()}. The archive structure may differ.`)
  }

  initDB()
  await createAppDatabase()
  markReady()
  return true
}

function initDB() {
  const dataDir = pgDataDir()
  if (fs.existsSync(dataDir) && fs.readdirSync(dataDir).length > 0) {
    log('Database already initialized')
    return
  }
  fs.mkdirSync(dataDir, { recursive: true })
  log('Initializing PostgreSQL database...')
  const result = execSync(`"${path.join(pgBinDir(), 'initdb.exe')}" -D "${dataDir}" --username=postgres --auth=scram-sha-256 --encoding=UTF8 --locale=en-US`, {
    cwd: pgBinDir(),
    timeout: 60000,
  })
  log(result.toString())
  log('Database initialized')
}

async function createAppDatabase() {
  log('Starting PostgreSQL to create database...')
  await startPostgreSQL()

  const psql = path.join(pgBinDir(), 'psql.exe')

  const runSQL = (sql) => {
    execSync(`"${psql}" -U postgres -c "${sql}"`, {
      cwd: pgBinDir(),
      env: { ...process.env, PGPASSWORD: '' },
      timeout: 10000,
    })
  }

  const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

  let ready = false
  for (let i = 0; i < 10; i++) {
    try {
      execSync(`"${psql}" -U postgres -c "SELECT 1"`, {
        cwd: pgBinDir(),
        env: { ...process.env, PGPASSWORD: '' },
        timeout: 5000,
      })
      ready = true
      break
    } catch (e) {
      log('Waiting for PostgreSQL to accept connections...')
      await sleep(2000)
    }
  }
  if (!ready) throw new Error('PostgreSQL did not become ready for connections')

  log('Creating user and database...')
  try { runSQL(`CREATE USER ${PG_USER} WITH PASSWORD '${PG_PASSWORD}'`) } catch (e) { log('User may already exist:', e.message.slice(0, 80)) }
  try { runSQL(`ALTER USER ${PG_USER} CREATEDB`) } catch (e) { log(e.message.slice(0, 80)) }
  try { runSQL(`CREATE DATABASE ${PG_DATABASE} OWNER ${PG_USER}`) } catch (e) { log('Database may already exist:', e.message.slice(0, 80)) }
  try { runSQL(`GRANT ALL PRIVILEGES ON DATABASE ${PG_DATABASE} TO ${PG_USER}`) } catch (e) { log(e.message.slice(0, 80)) }
  log('Database setup complete')
}

async function startPostgreSQL() {
  if (pgProcess) {
    log('PostgreSQL already running')
    return
  }

  log('Starting PostgreSQL...')

  const pgExe = path.join(pgBinDir(), 'postgres.exe')
  pgProcess = spawn(pgExe, [
    '-D', pgDataDir(),
    '-p', String(PG_PORT),
    '-k', pgDataDir(),
  ], {
    cwd: pgBinDir(),
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env },
  })

  pgProcess.stdout.on('data', d => process.stdout.write(`[pg] ${d}`))
  pgProcess.stderr.on('data', d => process.stderr.write(`[pg] ${d}`))

  pgProcess.on('exit', (code) => {
    log(`PostgreSQL exited (code=${code})`)
    pgProcess = null
  })

  let attempts = 0
  const maxAttempts = 20
  return new Promise((resolve, reject) => {
    const check = () => {
      attempts++
      try {
        execSync(`"${path.join(pgBinDir(), 'pg_isready.exe')}" -h 127.0.0.1 -p ${PG_PORT}`, {
          cwd: pgBinDir(),
          timeout: 3000,
        })
        log('PostgreSQL is ready')
        resolve()
      } catch (e) {
        if (attempts < maxAttempts) {
          setTimeout(check, 1000)
        } else {
          reject(new Error('PostgreSQL failed to start'))
        }
      }
    }
    setTimeout(check, 2000)
  })
}

function stopPostgreSQL() {
  log('Stopping PostgreSQL...')
  const pgCtl = path.join(pgBinDir(), 'pg_ctl.exe')
  if (fs.existsSync(pgCtl)) {
    try {
      execSync(`"${pgCtl}" stop -D "${pgDataDir()}" -m fast`, {
        cwd: pgBinDir(),
        timeout: 10000,
      })
    } catch (e) {
      log('pg_ctl stop (expected if not running):', e.message.slice(0, 100))
    }
  }
  if (pgProcess) {
    try {
      spawn('taskkill', ['/PID', String(pgProcess.pid), '/F', '/T'])
    } catch { /* ignore */ }
    pgProcess = null
  }
  log('PostgreSQL stopped')
}

function getDatabaseUrl() {
  return `postgresql+asyncpg://${PG_USER}:${PG_PASSWORD}@127.0.0.1:${PG_PORT}/${PG_DATABASE}`
}

function getSyncDatabaseUrl() {
  return `postgresql+psycopg://${PG_USER}:${PG_PASSWORD}@127.0.0.1:${PG_PORT}/${PG_DATABASE}`
}

module.exports = {
  ensurePostgreSQL,
  startPostgreSQL,
  stopPostgreSQL,
  getDatabaseUrl,
  getSyncDatabaseUrl,
  PG_PORT,
}
