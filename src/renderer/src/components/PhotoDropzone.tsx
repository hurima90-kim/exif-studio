import { UploadCloud } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useDropzone, type FileRejection } from 'react-dropzone'

import { cn } from '@/lib/utils'
import type { Photo } from '../../types/photo'
import type { ImportMessage } from '../../utils/importPhotos.worker'

interface Props {
  onImport: (photos: Photo[], selectFirst: boolean) => void
}

export default function PhotoDropzone({ onImport }: Props): React.JSX.Element {
  const workerRef = useRef<Worker | null>(null)
  const [progress, setProgress] = useState<string | null>(null)
  const [failures, setFailures] = useState<string[]>([])

  useEffect(() => () => workerRef.current?.terminate(), [])

  const onDrop = (files: File[], fileRejections: FileRejection[]): void => {
    if (workerRef.current) return
    const failedNames = fileRejections.map(({ file }) => file.name)
    setFailures([])
    if (files.length === 0) {
      setFailures(failedNames)
      return
    }

    let processed = 0
    let firstBatch = true
    let queued: Array<Omit<Photo, 'thumbnailUrl'> & { thumbnail: Blob | null }> = []
    const publishPhotos = (): void => {
      if (queued.length === 0) return
      onImport(
        queued.map(({ thumbnail, ...photo }) => ({
          ...photo,
          thumbnailUrl: thumbnail ? URL.createObjectURL(thumbnail) : null
        })),
        firstBatch
      )
      queued = []
      firstBatch = false
    }
    const finish = (): void => {
      workerRef.current?.terminate()
      workerRef.current = null
      publishPhotos()
      setProgress(null)
      setFailures(failedNames.concat(files.slice(processed).map(({ name }) => name)))
    }

    try {
      const worker = new Worker(new URL('../../utils/importPhotos.worker.ts', import.meta.url), {
        type: 'module'
      })
      workerRef.current = worker
      setProgress(`Importing 0 / ${files.length}…`)
      worker.onerror = finish
      worker.onmessageerror = finish
      worker.onmessage = ({ data }: MessageEvent<ImportMessage>) => {
        if (data.type === 'done') {
          finish()
          return
        }
        const file = files[data.index]
        processed++
        if (data.type === 'photo') {
          queued.push({
            id: crypto.randomUUID(),
            name: file.name,
            file,
            thumbnail: data.thumbnail,
            metadata: data.metadata
          })
        } else {
          failedNames.push(file.name)
        }
        if (processed === 1 || processed % 8 === 0) {
          publishPhotos()
          setProgress(`Importing ${processed} / ${files.length}…`)
        }
      }
      worker.postMessage(files)
    } catch {
      finish()
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: progress !== null,
    multiple: true,
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/tiff': ['.tif', '.tiff'] }
  })

  return (
    <>
      <div {...getRootProps({ className: cn('dropzone', isDragActive && 'dropzone-active') })}>
        <input {...getInputProps()} />
        <UploadCloud aria-hidden="true" />
        <strong>{progress || (isDragActive ? 'Drop images here' : 'Add or drop photos')}</strong>
        <span>JPG, JPEG, TIFF</span>
      </div>
      <p className="sr-only" role="status">
        {progress}
      </p>
      {failures.length > 0 && (
        <p className="import-error" role="status" title={failures.join('\n')}>
          Could not import {failures.length} {failures.length === 1 ? 'photo' : 'photos'}.{' '}
          {failures.slice(0, 3).join(', ')}
          {failures.length > 3 ? '…' : ''}
        </p>
      )}
    </>
  )
}
