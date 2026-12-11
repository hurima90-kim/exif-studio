import { contextBridge, ipcRenderer } from 'electron'
import { MAX_EXPORT_JPEG_BYTES } from '../shared/limits'

// Custom APIs for renderer
const api = {
  loadPhotographer: (): Promise<string> => ipcRenderer.invoke('photographer:load'),
  savePhotographer: (name: string): Promise<void> => ipcRenderer.invoke('photographer:save', name),
  saveCaptionedImage: async (
    name: string,
    bytes: ArrayBuffer
  ): Promise<'saved' | 'cancelled' | 'exists'> => {
    if (!(bytes instanceof ArrayBuffer) || bytes.byteLength > MAX_EXPORT_JPEG_BYTES) {
      throw new RangeError('Invalid JPEG buffer size')
    }
    return ipcRenderer.invoke('caption:save-image', name, bytes)
  }
}

if (process.isMainFrame) contextBridge.exposeInMainWorld('api', api)
