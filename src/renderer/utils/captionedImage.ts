export const CAPTION_PREVIEW_EDGE = 960
const EXPORT_MAX_EDGE = 8192
const EXPORT_MAX_PIXELS = 24_000_000

function wrapCaption(
  ctx: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D,
  caption: string,
  width: number
): string[] {
  const lines: string[] = []
  let line = ''

  for (const word of caption.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width <= width) {
      line = next
      continue
    }
    if (line) lines.push(line)
    line = ''

    for (const character of word) {
      if (line && ctx.measureText(line + character).width > width) {
        lines.push(line)
        line = ''
      }
      line += character
    }
  }

  if (line) lines.push(line)
  return lines
}

export function drawCaptionedImage(
  canvas: HTMLCanvasElement | OffscreenCanvas,
  image: ImageBitmap,
  caption: string,
  maxEdge = EXPORT_MAX_EDGE
): boolean {
  const { width, height } = image
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx || !width || !height) throw new Error('Could not prepare the image canvas')

  const sidePadding = width * 0.035
  const verticalPadding = width * 0.012
  const fontSize = width * 0.025
  const lineHeight = fontSize * 1.24
  const font = `italic 600 ${fontSize}px system-ui, sans-serif`
  ctx.font = font
  const lines = wrapCaption(ctx, caption, width - 2 * sidePadding)
  const outputHeight = Math.ceil(height + 2 * verticalPadding + lines.length * lineHeight)
  const scale = Math.min(
    1,
    maxEdge / Math.max(width, outputHeight),
    Math.sqrt(EXPORT_MAX_PIXELS / (width * outputHeight))
  )

  canvas.width = Math.max(1, Math.floor(width * scale))
  canvas.height = Math.max(1, Math.floor(outputHeight * scale))
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, width, outputHeight)
  ctx.drawImage(image, 0, 0, width, height)
  ctx.font = font
  ctx.fillStyle = '#fff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  lines.forEach((line, index) => {
    ctx.fillText(line, width / 2, height + verticalPadding + (index + 0.5) * lineHeight)
  })
  return scale < 1
}
