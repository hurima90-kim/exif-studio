import { app, shell, BrowserWindow, dialog, ipcMain } from 'electron'
import { randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'path'
import icon from '../../resources/icon.png?asset'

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
      sandbox: false
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow.show()
  })

  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  // HMR for renderer base on electron-vite cli.
  // Load the remote URL for development or the local html file for production.
  if (!app.isPackaged && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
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

  // IPC test
  ipcMain.on('ping', () => console.log('pong'))

  const userDataPath = app.getPath('userData')
  const photographerPath = join(userDataPath, 'photographer.txt')
  ipcMain.handle('photographer:load', async () => {
    try {
      return await readFile(photographerPath, 'utf8')
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return ''
      throw error
    }
  })
  ipcMain.handle('photographer:save', async (_event, name: unknown) => {
    if (typeof name !== 'string') throw new TypeError('Photographer name must be text')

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
    if (typeof name !== 'string' || !(bytes instanceof ArrayBuffer)) {
      throw new TypeError('Expected a file name and JPEG data')
    }
    const image = Buffer.from(bytes)
    if (image.length < 4 || image[0] !== 0xff || image[1] !== 0xd8) {
      throw new TypeError('Invalid JPEG data')
    }

    const filename = name.replace(/[<>:"/\\|?*\p{Cc}]/gu, '_').replace(/\.[^.]+$/, '')
    const options = {
      title: 'Save captioned image',
      defaultPath: `${filename || 'photo'}-caption.jpg`,
      filters: [{ name: 'JPEG image', extensions: ['jpg', 'jpeg'] }]
    }
    const parent = BrowserWindow.fromWebContents(event.sender)
    const { canceled, filePath } = await (parent
      ? dialog.showSaveDialog(parent, options)
      : dialog.showSaveDialog(options))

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
