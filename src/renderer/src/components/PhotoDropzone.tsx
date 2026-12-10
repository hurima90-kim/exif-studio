import { UploadCloud } from 'lucide-react'
import { flushSync } from 'react-dom'
import { useDropzone, type FileRejection } from 'react-dropzone'

import { cn } from '@/lib/utils'
import { extractMetadata } from '../../utils/extractMetadata'
import type { Photo } from '../../types/photo'

interface Props {
  onImport: (photos: Photo[]) => void
}

export default function PhotoDropzone({ onImport }: Props): React.JSX.Element {
  const onDrop = async (files: File[], fileRejections: FileRejection[]): Promise<void> => {
    const results = await Promise.allSettled(
      files.map(async (file): Promise<Photo> => {
        const metadata = await extractMetadata(file)

        return {
          id: crypto.randomUUID(),
          name: file.name,
          preview: URL.createObjectURL(file),
          metadata
        }
      })
    )

    const photos: Photo[] = []
    const failedNames = fileRejections.map(({ file }) => file.name)

    results.forEach((result, index) => {
      if (result.status === 'fulfilled') {
        photos.push(result.value)
        if (import.meta.env.DEV) {
          console.log('[EXIF]', result.value.name, result.value.metadata)
        }
        return
      }

      failedNames.push(files[index].name)
      if (import.meta.env.DEV) {
        console.warn('[EXIF] Could not import', files[index].name, result.reason)
      }
    })

    if (failedNames.length === 0) {
      onImport(photos)
      return
    }

    // Commit successful imports before the blocking alert opens.
    if (photos.length > 0) flushSync(() => onImport(photos))
    const fileList = failedNames.map((name) => `• ${name}`).join('\n')
    window.alert(
      `Import failed for the following files. They could not be read or are unsupported.\n\n${fileList}`
    )
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: true,
    accept: { 'image/jpeg': ['.jpg', '.jpeg'], 'image/tiff': ['.tif', '.tiff'] }
  })

  return (
    <div {...getRootProps({ className: cn('dropzone', isDragActive && 'dropzone-active') })}>
      <input {...getInputProps()} />
      <UploadCloud aria-hidden="true" />
      <strong>{isDragActive ? 'Drop images here' : 'Add or drop photos'}</strong>
      <span>JPG, JPEG, TIFF</span>
    </div>
  )
}
