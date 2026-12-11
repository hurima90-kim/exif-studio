declare global {
  interface Window {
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

export {}
