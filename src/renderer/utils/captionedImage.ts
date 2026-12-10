export async function loadCaptionImage(source: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = source
  await image.decode()
  return image
}

function wrapCaption(ctx: CanvasRenderingContext2D, caption: string, width: number): string[] {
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
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  caption: string,
  previewLimit?: number
): void {
  const { naturalWidth: width, naturalHeight: height } = image
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx || !width || !height) throw new Error('Could not prepare the image canvas')

  const sidePadding = width * 0.035
  const verticalPadding = width * 0.012
  const fontSize = width * 0.025
  const lineHeight = fontSize * 1.24
  const font = `italic 600 ${fontSize}px system-ui, sans-serif`
  ctx.font = font
  const lines = wrapCaption(ctx, caption, width - 2 * sidePadding)
  const outputHeight = height + 2 * verticalPadding + lines.length * lineHeight
  const scale = previewLimit ? Math.min(1, previewLimit / Math.max(width, outputHeight)) : 1

  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(outputHeight * scale)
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
}

export function encodeCaptionedJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.type === 'image/jpeg') resolve(blob)
        else reject(new Error('Could not encode the JPEG'))
      },
      'image/jpeg',
      0.95
    )
  })
}
