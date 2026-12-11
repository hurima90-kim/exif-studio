import { contextBridge, ipcRenderer } from 'electron'

// Custom APIs for renderer
const api = {
  loadPhotographer: (): Promise<string> => ipcRenderer.invoke('photographer:load'),
  savePhotographer: (name: string): Promise<void> => ipcRenderer.invoke('photographer:save', name),
  saveCaptionedImage: (
    name: string,
    bytes: ArrayBuffer
  ): Promise<'saved' | 'cancelled' | 'exists'> =>
    ipcRenderer.invoke('caption:save-image', name, bytes)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.api = api
}
