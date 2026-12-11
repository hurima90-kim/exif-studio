import type { PhotoMetadata } from '../types/photo'
import { extractMetadata } from './extractMetadata'
import { drawScaledImage } from './scaledImage'

export type ImportMessage =
  | { type: 'photo'; index: number; metadata: PhotoMetadata; thumbnail: Blob | null }
  | { type: 'failed'; index: number }
  | { type: 'done' }

async function importPhoto(file: File): Promise<{
  metadata: PhotoMetadata
  thumbnail: Blob | null
}> {
  const metadata = await extractMetadata(file)
  let bitmap: ImageBitmap | undefined
  let canvas: OffscreenCanvas | undefined
  try {
    bitmap = await createImageBitmap(file)
    if (!metadata.width || !metadata.height) {
      metadata.width = bitmap.width
      metadata.height = bitmap.height
    }
    canvas = drawScaledImage(bitmap, 128)
    bitmap.close()
    return { metadata, thumbnail: await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.8 }) }
  } catch (error) {
    if (!metadata.width || !metadata.height) throw error
    // Some TIFFs have readable EXIF but cannot be decoded by Chromium.
    return { metadata, thumbnail: null }
  } finally {
    bitmap?.close()
    if (canvas) canvas.width = 0
  }
}

self.onmessage = async ({ data: files }: MessageEvent<File[]>) => {
  const send = (message: ImportMessage): void => self.postMessage(message)
  for (const [index, file] of files.entries()) {
    try {
      send({ type: 'photo', index, ...(await importPhoto(file)) })
    } catch {
      send({ type: 'failed', index })
    }
  }
  send({ type: 'done' })
}
