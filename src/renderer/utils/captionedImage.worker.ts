import { CAPTION_PREVIEW_EDGE, drawCaptionedImage } from './captionedImage'
import { drawScaledImage } from './scaledImage'

export type CaptionRequest = { file: File } & (
  { type: 'preview' } | { type: 'export'; caption: string }
)

export type CaptionResult =
  | { type: 'preview'; bitmap: ImageBitmap }
  | { type: 'export'; bytes: ArrayBuffer; resized: boolean }
  | { type: 'error'; phase: 'decode' | 'encode' }

self.onmessage = async ({ data }: MessageEvent<CaptionRequest>) => {
  const send = (result: CaptionResult, transfer: Transferable[] = []): void => {
    self.postMessage(result, { transfer })
  }
  let image: ImageBitmap | undefined
  let canvas: OffscreenCanvas | undefined
  let phase: 'decode' | 'encode' = 'decode'
  try {
    image = await createImageBitmap(data.file)
    phase = 'encode'
    if (data.type === 'preview') {
      canvas = drawScaledImage(image, CAPTION_PREVIEW_EDGE)
      const bitmap = canvas.transferToImageBitmap()
      send({ type: 'preview', bitmap }, [bitmap])
      return
    }

    canvas = new OffscreenCanvas(1, 1)
    const resized = drawCaptionedImage(canvas, image, data.caption)
    image.close()
    image = undefined
    const jpeg = await canvas.convertToBlob({ type: 'image/jpeg', quality: 0.95 })
    canvas.width = 0
    const bytes = await jpeg.arrayBuffer()
    send({ type: 'export', bytes, resized }, [bytes])
  } catch {
    send({ type: 'error', phase })
  } finally {
    image?.close()
    if (canvas) canvas.width = 0
  }
}
