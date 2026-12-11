import { Check, Download, Eye } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { MAX_EXPORT_JPEG_BYTES } from '../../../shared/limits'
import type { Photo } from '../../types/photo'
import { CAPTION_PREVIEW_EDGE, drawCaptionedImage } from '../../utils/captionedImage'
import type { CaptionRequest, CaptionResult } from '../../utils/captionedImage.worker'

interface Props {
  photo: Photo
  caption: string
  saving: boolean
  onSavingChange: (saving: boolean) => void
}

function runCaptionWorker(request: CaptionRequest, signal?: AbortSignal): Promise<CaptionResult> {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const worker = new Worker(new URL('../../utils/captionedImage.worker.ts', import.meta.url), {
      type: 'module'
    })
    const cleanup = (): void => {
      signal?.removeEventListener('abort', abort)
      worker.terminate()
    }
    const abort = (): void => {
      cleanup()
      reject(signal?.reason)
    }
    const fail = (): void => {
      cleanup()
      reject(new Error('Image processing worker failed'))
    }
    signal?.addEventListener('abort', abort, { once: true })
    worker.onerror = fail
    worker.onmessageerror = fail
    worker.onmessage = ({ data }: MessageEvent<CaptionResult>) => {
      cleanup()
      resolve(data)
    }
    try {
      worker.postMessage(request)
    } catch (error) {
      cleanup()
      reject(error)
    }
  })
}

export default function CaptionedImageExport({
  photo,
  caption,
  saving,
  onSavingChange
}: Props): React.JSX.Element {
  const [showPreview, setShowPreview] = useState(false)
  const [previewFailed, setPreviewFailed] = useState(false)
  const [preview, setPreview] = useState<ImageBitmap | null>(null)
  const [status, setStatus] = useState<'saved' | 'resized' | { error: string } | null>(null)
  const previewCanvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!showPreview) return
    const controller = new AbortController()
    let bitmap: ImageBitmap | undefined
    void runCaptionWorker({ type: 'preview', file: photo.file }, controller.signal)
      .then((result) => {
        if (result.type !== 'preview') throw new Error('Could not decode preview')
        if (controller.signal.aborted) {
          result.bitmap.close()
          return
        }
        bitmap = result.bitmap
        setPreview(bitmap)
      })
      .catch(() => {
        if (!controller.signal.aborted) setPreviewFailed(true)
      })
    return () => {
      controller.abort()
      bitmap?.close()
    }
  }, [showPreview, photo.file])

  useEffect(() => {
    const canvas = previewCanvas.current
    if (!canvas || !preview || !caption) return
    drawCaptionedImage(canvas, preview, caption, CAPTION_PREVIEW_EDGE)
    return () => {
      canvas.width = 0
    }
  }, [preview, caption])

  const exportImage = async (): Promise<void> => {
    if (!caption || saving) return
    const saveImage = window.api?.saveCaptionedImage
    if (typeof saveImage !== 'function') {
      setStatus({ error: 'Image export is unavailable. Quit and restart EXIF Studio.' })
      return
    }

    onSavingChange(true)
    setStatus(null)

    let phase: 'decode' | 'encode' | 'save' = 'encode'
    try {
      const encoded = await runCaptionWorker({ type: 'export', file: photo.file, caption })
      if (encoded.type === 'error') {
        phase = encoded.phase
        throw new Error(`Image processing failed during ${phase}`)
      }
      if (encoded.type !== 'export') throw new Error('Unexpected image worker response')
      if (encoded.bytes.byteLength > MAX_EXPORT_JPEG_BYTES) {
        setStatus({ error: 'The captioned JPEG exceeds 64 MiB. Try a smaller image.' })
        return
      }
      phase = 'save'
      const result = await saveImage(photo.name, encoded.bytes)

      if (result === 'saved') setStatus(encoded.resized ? 'resized' : 'saved')
      if (result === 'exists') {
        setStatus({ error: 'A file already exists there. Choose a different name.' })
      }
    } catch (error) {
      console.error(`Captioned image export failed during ${phase}:`, error)
      if (phase === 'decode') {
        setStatus({
          error: 'This photo could not be decoded for export. Try a JPEG copy of the photo.'
        })
      } else if (phase === 'encode') {
        setStatus({ error: 'Could not generate the captioned JPEG. Try a smaller image.' })
      } else if (String(error).includes('No handler registered')) {
        setStatus({ error: 'Image export is unavailable. Quit and restart EXIF Studio.' })
      } else {
        setStatus({
          error: 'Could not open the save window or save the JPEG. See the console for details.'
        })
      }
    } finally {
      onSavingChange(false)
    }
  }

  return (
    <div className="caption-export">
      <div className="caption-export-toolbar">
        <p className="caption-feedback" role="status">
          {(status === 'saved' || status === 'resized') && (
            <>
              <Check size={14} aria-hidden="true" />
              {status === 'resized' ? 'Image saved at a reduced resolution' : 'Image saved'}
            </>
          )}
        </p>
        <div className="caption-export-actions">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-expanded={showPreview}
            aria-controls="caption-image-preview"
            disabled={!caption}
            onClick={() => {
              setShowPreview(!showPreview)
              setPreview(null)
              setPreviewFailed(false)
            }}
          >
            <Eye size={16} aria-hidden="true" />
            {showPreview ? 'Hide preview' : 'Preview image'}
          </Button>
          <Button type="button" size="sm" disabled={!caption || saving} onClick={exportImage}>
            <Download size={16} aria-hidden="true" />
            {saving ? 'Exporting…' : 'Export image'}
          </Button>
        </div>
      </div>
      {typeof status === 'object' && status && (
        <p className="caption-feedback is-error" role="alert">
          {status.error}
        </p>
      )}
      <div id="caption-image-preview" hidden={!showPreview || !caption}>
        {showPreview && caption && (
          <canvas
            className="caption-image"
            ref={previewCanvas}
            role="img"
            aria-label={`Captioned preview of ${photo.name}`}
            hidden={!preview || previewFailed}
          />
        )}
        {previewFailed && (
          <p className="caption-feedback is-error" role="status">
            This photo could not be decoded for preview.
          </p>
        )}
      </div>
    </div>
  )
}
