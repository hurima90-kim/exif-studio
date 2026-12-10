import { Download } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import type { Photo } from '../../types/photo'
import {
  drawCaptionedImage,
  encodeCaptionedJpeg,
  loadCaptionImage
} from '../../utils/captionedImage'

interface Props {
  photo: Photo
  caption: string
}

export default function CaptionedImageExport({ photo, caption }: Props): React.JSX.Element {
  const [showPreview, setShowPreview] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState('')
  const previewCanvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = previewCanvas.current
    if (!showPreview || !canvas || !caption) return

    let active = true
    void loadCaptionImage(photo.preview)
      .then((image) => {
        if (!active) return
        drawCaptionedImage(canvas, image, caption, 960)
        setPreviewFailed(false)
      })
      .catch(() => {
        if (active) setPreviewFailed(true)
      })
    return () => {
      active = false
    }
  }, [showPreview, photo.preview, caption])

  const exportImage = async (): Promise<void> => {
    if (!caption || saving) return
    const saveImage = window.api?.saveCaptionedImage
    if (typeof saveImage !== 'function') {
      setStatus('Image export is unavailable. Quit and restart EXIF Studio.')
      return
    }

    setSaving(true)
    setStatus('')

    let canvas: HTMLCanvasElement | undefined
    let phase: 'decode' | 'encode' | 'save' = 'decode'
    try {
      const image = await loadCaptionImage(photo.preview)
      phase = 'encode'
      canvas = document.createElement('canvas')
      drawCaptionedImage(canvas, image, caption)
      const jpeg = await encodeCaptionedJpeg(canvas)
      canvas.width = 0
      canvas = undefined
      const bytes = await jpeg.arrayBuffer()
      phase = 'save'
      const result = await saveImage(photo.name, bytes)

      if (result === 'saved') setStatus('Captioned image saved.')
      if (result === 'exists') setStatus('A file already exists there. Choose a different name.')
    } catch (error) {
      console.error(`Captioned image export failed during ${phase}:`, error)
      if (phase === 'decode') {
        setStatus('This photo could not be decoded for export. Try a JPEG copy of the photo.')
      } else if (phase === 'encode') {
        setStatus('Could not generate the captioned JPEG. Try a smaller image.')
      } else if (String(error).includes('No handler registered')) {
        setStatus('Image export is unavailable. Quit and restart EXIF Studio.')
      } else {
        setStatus('Could not open the save window or save the JPEG. See the console for details.')
      }
    } finally {
      if (canvas) canvas.width = 0
      setSaving(false)
    }
  }

  return (
    <div className="caption-export">
      <div className="caption-export-actions">
        <Button
          type="button"
          variant="outline"
          aria-expanded={showPreview}
          aria-controls="caption-image-preview"
          disabled={!caption}
          onClick={() => setShowPreview((visible) => !visible)}
        >
          {showPreview ? 'Hide image preview' : 'Preview image'}
        </Button>
        <Button type="button" variant="outline" disabled={!caption || saving} onClick={exportImage}>
          <Download size={16} aria-hidden="true" />
          {saving ? 'Exporting…' : 'Export image'}
        </Button>
      </div>
      {status && (
        <p className="caption-export-status" role="status">
          {status}
        </p>
      )}
      <div id="caption-image-preview" hidden={!showPreview || !caption}>
        {showPreview && caption && (
          <canvas
            className="caption-image"
            ref={previewCanvas}
            role="img"
            aria-label={`Captioned preview of ${photo.name}`}
            hidden={previewFailed}
          />
        )}
        {previewFailed && (
          <p className="caption-export-status" role="status">
            This photo could not be decoded for preview.
          </p>
        )}
      </div>
    </div>
  )
}
