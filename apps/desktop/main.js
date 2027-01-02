/**
 * The gemseek desktop app for Windows, Mac and Linux.
 *
 * It starts the same local server as `gemseek web`, on a free port that only
 * this computer can reach, and shows it in a window. The server stops when the
 * app quits.
 * @module gemseek-desktop
 */
import { app, BrowserWindow, dialog, Menu, session, shell, systemPreferences } from 'electron'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { startServer } from './lib/server.js'
import { readShellEnvironment } from './lib/shell-environment.js'

const RUNTIME = app.isPackaged ? join(process.resourcesPath, 'runtime', 'app.asar') : join(import.meta.dirname, 'runtime')
const NOTICES = join(app.isPackaged ? process.resourcesPath : RUNTIME, 'THIRD_PARTY_NOTICES.md')
const STATUS_PAGE = join(import.meta.dirname, 'status.html')
const GROUND = '#0D2B24'

/** What the app's own page may ask the system for. Everything else is refused. */
const PERMISSIONS = new Set(['clipboard-sanitized-write', 'notifications', 'fullscreen'])

/**
 * Decide whether the page may use the microphone, which dictation needs. The camera stays off.
 * @param {readonly string[]} types - what the page wants to record.
 * @returns {Promise<boolean>} whether it may. A Mac asks the person the first time.
 */
async function mayRecord(types = []) {
  if (types.length === 0 || types.some(type => type !== 'audio')) return false
  return process.platform !== 'darwin' || systemPreferences.askForMediaAccess('microphone')
}

let server
let window
let quitting = false

/** Open a web address in the person's browser. Other schemes could start programs, so they are ignored. */
function openOutside(address) {
  if (/^https?:\/\//i.test(address)) void shell.openExternal(address)
}

function createWindow() {
  window = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 480,
    title: 'gemseek', backgroundColor: GROUND,
    webPreferences: {
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false,
    },
  })
  const { webContents } = window
  const isApp = address => server !== undefined && URL.canParse(address) && new URL(address).origin === server.origin

  webContents.setWindowOpenHandler(({ url }) => {
    openOutside(url)
    return { action: 'deny' }
  })
  webContents.on('will-navigate', (event) => {
    if (isApp(event.url)) return
    event.preventDefault()
    openOutside(event.url)
  })
  webContents.session.setPermissionRequestHandler((contents, permission, answer, { isMainFrame, requestingUrl, mediaTypes }) => {
    if (contents !== webContents || !isApp(contents.getURL())) answer(false)
    else if (permission !== 'media') answer(PERMISSIONS.has(permission))
    // A frame inside the page can show something else, so only the page itself may record.
    else if (!isMainFrame || !isApp(requestingUrl)) answer(false)
    else mayRecord(mediaTypes).then(answer, () => answer(false))
  })
  window.on('closed', () => { window = undefined })
}

const showStatus = (state, detail = '') => window?.loadFile(STATUS_PAGE, { query: { state, detail } })

async function open() {
  createWindow()
  await showStatus('starting')
  try {
    const load = file => import(pathToFileURL(join(RUNTIME, 'packages', 'gemseek', 'lib', file)).href)
    const [{ planLaunch }, { offerDictation }] = await Promise.all([load('index.js'), load('profile.js')])
    const workspace = process.env.GEMSEEK_WORKSPACE || join(app.getPath('documents'), 'gemseek')
    mkdirSync(workspace, { recursive: true })
    const launch = planLaunch(['web', '--no-open', '--port', '0', '-C', workspace], await readShellEnvironment(), workspace)
    offerDictation(launch.env.DSH_HOME)
    server = await startServer(launch, (output) => {
      server = undefined
      if (!quitting) void showStatus('stopped', output)
    })
    if (quitting) return server.stop()
    await window?.loadURL(server.address)
  } catch (error) {
    if (!quitting) await showStatus('failed', error.message)
  }
}

function setMenu() {
  const help = {
    role: 'help',
    submenu: [
      { label: 'gemseek on GitHub', click: () => openOutside('https://github.com/onyxtide/gemseek') },
      { label: 'Privacy', click: () => openOutside('https://github.com/onyxtide/gemseek/blob/main/PRIVACY.md') },
      { label: 'Licenses', click: () => void shell.openPath(NOTICES) },
      ...process.platform === 'darwin' ? [] : [{ type: 'separator' }, { label: 'About gemseek', click: () => app.showAboutPanel() }],
    ],
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...process.platform === 'darwin' ? [{ role: 'appMenu' }] : [],
    { role: 'fileMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' }, help,
  ]))
  app.setAboutPanelOptions({
    applicationName: 'gemseek',
    applicationVersion: app.getVersion(),
    copyright: 'Copyright 2027 The gemseek contributors. Apache License 2.0.\nBuilt on DeepSeek Harness. Not affiliated with Google or DeepSeek.',
  })
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    if (window?.isMinimized()) window.restore()
    window?.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.on('before-quit', (event) => {
    if (quitting) return
    quitting = true
    if (server === undefined) return
    // Wait for the server, so that no agent keeps running after the window is gone.
    event.preventDefault()
    void server.stop().finally(() => app.quit())
  })
  app.whenReady().then(() => {
    // Without this, Chromium downloads a spelling dictionary from a Google server on Windows and Linux, even with the checker off.
    session.defaultSession.setSpellCheckerLanguages([])
    setMenu()
    return open()
  }).catch((error) => {
    dialog.showErrorBox('gemseek could not start', error.message)
    app.quit()
  })
}
