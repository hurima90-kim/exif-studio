import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  type IpcMainInvokeEvent,
  type WebContents
} from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'path'
import { pathToFileURL } from 'node:url'
import icon from '../../resources/icon.png?asset'
import { MAX_EXPORT_JPEG_BYTES, MAX_PHOTOGRAPHER_NAME_LENGTH } from '../shared/limits'

const trustedRenderers = new WeakMap<WebContents, string>()

function requireAppWindow(event: IpcMainInvokeEvent): BrowserWindow {
  const frame = event.senderFrame
  const window = BrowserWindow.fromWebContents(event.sender)
  if (
    !window ||
    !frame ||
    frame.parent !== null ||
    frame.url !== trustedRenderers.get(event.sender)
  ) {
    throw new Error('Untrusted IPC sender')
  }
  return window
}

function watchWindowShortcuts(window: BrowserWindow): void {
  window.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return

    if (!app.isPackaged && input.key === 'F12') {
      window.webContents.toggleDevTools()
      event.preventDefault()
      return
    }

    const reloadShortcut =
      input.key === 'F5' || ((input.control || input.meta) && input.key.toLowerCase() === 'r')
    if (app.isPackaged && reloadShortcut) event.preventDefault()
  })
}

function createWindow(): void {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 900,
    height: 670,
    show: false,
    autoHideMenuBar: true,
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  const contents = mainWindow.webContents
  contents.setWindowOpenHandler(() => ({ action: 'deny' }))
  contents.on('will-navigate', (event) => event.preventDefault())
  contents.on('will-frame-navigate', (event) => event.preventDefault())
  contents.on('will-redirect', (event) => event.preventDefault())

  const devUrl = !app.isPackaged && process.env['ELECTRON_RENDERER_URL']
  const rendererUrl = devUrl
    ? new URL(devUrl).href
    : pathToFileURL(join(__dirname, '../renderer/index.html')).href
  trustedRenderers.set(contents, rendererUrl)
  // Recover if Chromium commits an internal page without a cancellable navigation event.
  contents.on('did-navigate', (_event, url) => {
    if (url !== rendererUrl) {
      void contents.loadURL(rendererUrl).catch((error) => {
        console.error('Could not restore the app page:', error)
      })
    }
  })
  void mainWindow.loadURL(rendererUrl)
}

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.whenReady().then(() => {
  // Match the installer appId in electron-builder.yml for Windows shortcuts.
  if (process.platform === 'win32') app.setAppUserModelId('io.github.hurima90-kim.exif-studio')

  // Open or close DevTools by F12 in development and ignore reload shortcuts in production.
  app.on('browser-window-created', (_, window) => {
    watchWindowShortcuts(window)
  })

  const userDataPath = app.getPath('userData')
  const photographerPath = join(userDataPath, 'photographer.txt')
  ipcMain.handle('photographer:load', async (event) => {
    requireAppWindow(event)
    try {
      return await readFile(photographerPath, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return ''
      throw error
    }
  })
  ipcMain.handle('photographer:save', async (event, name: unknown) => {
    requireAppWindow(event)
    if (typeof name !== 'string' || name.length > MAX_PHOTOGRAPHER_NAME_LENGTH) {
      throw new TypeError('Invalid photographer name')
    }

    await mkdir(userDataPath, { recursive: true })
    const temporaryPath = `${photographerPath}.${randomUUID()}.tmp`
    try {
      await writeFile(temporaryPath, name, { encoding: 'utf8', flag: 'wx' })
      await rename(temporaryPath, photographerPath)
    } catch (error) {
      await rm(temporaryPath, { force: true }).catch(() => {})
      throw error
    }
  })

  ipcMain.handle('caption:save-image', async (event, name: unknown, bytes: unknown) => {
    const parent = requireAppWindow(event)
    if (typeof name !== 'string' || name.length > 255 || !(bytes instanceof ArrayBuffer)) {
      throw new TypeError('Expected a file name and JPEG data')
    }
    if (bytes.byteLength > MAX_EXPORT_JPEG_BYTES)
      throw new RangeError('JPEG exceeds the save limit')
    const image = Buffer.from(bytes)
    if (
      image.length < 4 ||
      image.readUInt16BE(0) !== 0xffd8 ||
      image.readUInt16BE(image.length - 2) !== 0xffd9
    ) {
      throw new TypeError('Invalid JPEG data')
    }

    const filename = name.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_').replace(/\.[^.]+$/, '')
    const options = {
      title: 'Save captioned image',
      defaultPath: `${filename || 'photo'}-caption.jpg`,
      filters: [{ name: 'JPEG image', extensions: ['jpg', 'jpeg'] }]
    }
    const { canceled, filePath } = await dialog.showSaveDialog(parent, options)

    if (canceled || !filePath) return 'cancelled'
    const destination = /\.jpe?g$/i.test(filePath) ? filePath : `${filePath}.jpg`

    try {
      await writeFile(destination, image, { flag: 'wx' })
      return 'saved'
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') return 'exists'
      throw error
    }
  })

  createWindow()

  app.on('activate', function () {
    // On macOS it's common to re-create a window in the app when the
    // dock icon is clicked and there are no other windows open.
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
