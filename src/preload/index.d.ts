import { ElectronAPI } from '@electron-toolkit/preload'

declare global {
  interface Window {
    electron: ElectronAPI
    api: {
      loadPhotographer(): Promise<string>
      savePhotographer(name: string): Promise<void>
      saveCaptionedImage(
        name: string,
        bytes: ArrayBuffer
      ): Promise<'saved' | 'cancelled' | 'exists'>
    }
  }
}
