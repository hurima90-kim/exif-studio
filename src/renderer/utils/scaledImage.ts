export function drawScaledImage(bitmap: ImageBitmap, maxEdge: number): OffscreenCanvas {
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const canvas = new OffscreenCanvas(
    Math.max(1, Math.round(bitmap.width * scale)),
    Math.max(1, Math.round(bitmap.height * scale))
  )
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Could not prepare the image canvas')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}
