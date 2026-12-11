import { Aperture, Check, Copy, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { MAX_PHOTOGRAPHER_NAME_LENGTH } from '../../shared/limits'
import type { Photo } from '../types/photo'
import CaptionedImageExport from './components/CaptionedImageExport'
import MetadataTable from './components/MetadataTable'
import PhotoDropzone from './components/PhotoDropzone'
import { formatMetadataCaption } from '../utils/formatMetadata'

interface Gallery {
  photos: Photo[]
  selectedId: string | null
}

interface PhotographerStatus {
  kind: 'success' | 'error'
  message: string
}

function App(): React.JSX.Element {
  const [{ photos, selectedId }, setGallery] = useState<Gallery>({ photos: [], selectedId: null })
  const thumbnailUrls = useRef(new Set<string>())
  const [exporting, setExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [savedPhotographer, setSavedPhotographer] = useState('')
  const [photographerDraft, setPhotographerDraft] = useState<string | null>(null)
  const [photographerPending, setPhotographerPending] = useState(true)
  const [photographerStatus, setPhotographerStatus] = useState<PhotographerStatus | null>(null)
  const selected = photos.find((photo) => photo.id === selectedId)
  const photographer = photographerDraft ?? (savedPhotographer || selected?.metadata.author || '')

  useEffect(() => {
    const urls = thumbnailUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
      urls.clear()
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadPhotographer(): Promise<void> {
      try {
        const name = await window.api.loadPhotographer()
        if (active) setSavedPhotographer(name)
      } catch (error) {
        console.error('Could not load the saved photographer:', error)
        if (active) {
          setPhotographerStatus({
            kind: 'error',
            message: 'Could not load the saved photographer.'
          })
        }
      } finally {
        if (active) setPhotographerPending(false)
      }
    }

    void loadPhotographer()
    return () => {
      active = false
    }
  }, [])

  const savePhotographer = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    if (photographerPending) return

    const name = photographer.trim()
    setPhotographerPending(true)
    setPhotographerStatus(null)
    try {
      await window.api.savePhotographer(name)
    } catch (error) {
      // The file may have been saved even if the IPC call failed to return.
      try {
        const storedName = await window.api.loadPhotographer()
        if (storedName !== name) {
          console.error('Could not save the photographer:', error)
          setPhotographerStatus({
            kind: 'error',
            message: 'Could not save the photographer. Try again.'
          })
          return
        }
      } catch (readError) {
        console.error('Could not verify the photographer save:', error, readError)
        setPhotographerStatus({
          kind: 'error',
          message: 'Could not confirm that the photographer was saved.'
        })
        return
      }
    } finally {
      setPhotographerPending(false)
    }

    setSavedPhotographer(name)
    setPhotographerDraft(null)
    setPhotographerStatus({
      kind: 'success',
      message: name ? 'Photographer saved.' : 'Saved photographer cleared.'
    })
  }

  const handleImport = (added: Photo[], selectFirst: boolean): void => {
    if (added.length === 0) return
    for (const { thumbnailUrl } of added) {
      if (thumbnailUrl) thumbnailUrls.current.add(thumbnailUrl)
    }

    setGallery((current) => ({
      photos: [...current.photos, ...added],
      selectedId: selectFirst ? added[0].id : current.selectedId
    }))
  }

  const removePhoto = (photo: Photo): void => {
    setGallery((current) => {
      const index = current.photos.findIndex(({ id }) => id === photo.id)
      if (index === -1) return current

      const remaining = current.photos.filter(({ id }) => id !== photo.id)
      const neighbor = remaining[index] ?? remaining[index - 1]
      return {
        photos: remaining,
        selectedId: current.selectedId === photo.id ? (neighbor?.id ?? null) : current.selectedId
      }
    })
    if (photo.thumbnailUrl) {
      URL.revokeObjectURL(photo.thumbnailUrl)
      thumbnailUrls.current.delete(photo.thumbnailUrl)
    }
  }

  const selectPhoto = (id: string): void => {
    setGallery((current) => ({ ...current, selectedId: id }))
  }

  const navigatePhotos = (event: KeyboardEvent<HTMLLIElement>, index: number): void => {
    const { key, currentTarget } = event
    if (key !== 'ArrowUp' && key !== 'ArrowDown') return
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

    event.preventDefault()
    const nextPhoto = photos[key === 'ArrowUp' ? index - 1 : index + 1]
    if (!nextPhoto) return

    const nextItem =
      key === 'ArrowUp' ? currentTarget.previousElementSibling : currentTarget.nextElementSibling
    selectPhoto(nextPhoto.id)
    nextItem?.querySelector<HTMLButtonElement>('.photo-card')?.focus()
  }

  const metadataText = selected ? formatMetadataCaption(selected.metadata, photographer) : ''

  const copyMetadata = async (): Promise<void> => {
    await navigator.clipboard.writeText(metadataText)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
  }

  return (
    <main className="studio-shell">
      <header className="titlebar">
        <div className="brand">
          <Aperture aria-hidden="true" />
          <span>EXIF Studio</span>
        </div>
      </header>

      <section className="workspace">
        <aside className="photos-pane" aria-labelledby="photos-heading">
          <h2 id="photos-heading" className="photos-heading">
            Photos <span>· {photos.length}</span>
          </h2>
          <PhotoDropzone onImport={handleImport} />

          <ul className="photo-list" aria-label="Photo list">
            {photos.map((photo, index) => (
              <li
                className="thumbnail-item"
                key={photo.id}
                onKeyDown={(event) => navigatePhotos(event, index)}
              >
                <button
                  type="button"
                  className={cn('photo-card', selectedId === photo.id && 'selected')}
                  aria-pressed={selectedId === photo.id}
                  onClick={() => selectPhoto(photo.id)}
                >
                  {photo.thumbnailUrl ? (
                    <img src={photo.thumbnailUrl} alt="" loading="lazy" decoding="async" />
                  ) : (
                    <span className="thumbnail-placeholder" aria-hidden="true" />
                  )}
                  <span title={photo.name}>{photo.name}</span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="thumbnail-remove"
                  aria-label={`Remove ${photo.name}`}
                  title="Remove photo"
                  onClick={() => removePhoto(photo)}
                >
                  <X size={14} aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="metadata-pane" aria-labelledby="metadata-heading">
          <header className="metadata-heading">
            <div className="metadata-title">
              <h1 id="metadata-heading">Metadata</h1>
              <p>{selected?.name ?? 'No photo selected'}</p>
            </div>
            {selected && (
              <Button className="copy-button" onClick={copyMetadata} disabled={!metadataText}>
                {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
                {copied ? 'Copied' : 'Copy metadata'}
              </Button>
            )}
          </header>
          {selected && <MetadataTable photo={selected} />}

          <section className="caption-panel" aria-labelledby="caption-heading">
            <div className="caption-header">
              <h2 id="caption-heading">Caption</h2>
              <form className="photographer-form" onSubmit={savePhotographer}>
                <label htmlFor="photographer">Photographer</label>
                <div className="photographer-controls">
                  <Input
                    id="photographer"
                    value={photographer}
                    placeholder="Photographer name"
                    maxLength={MAX_PHOTOGRAPHER_NAME_LENGTH}
                    disabled={photographerPending}
                    onChange={(event) => {
                      setPhotographerDraft(event.target.value)
                      setPhotographerStatus(null)
                    }}
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    size="sm"
                    className="photographer-save"
                    disabled={photographerPending}
                  >
                    {photographerStatus?.kind === 'success' ? 'Saved' : 'Save'}
                  </Button>
                </div>
              </form>
            </div>
            <p
              className={
                photographerStatus?.kind === 'error' ? 'caption-feedback is-error' : 'sr-only'
              }
              role="status"
            >
              {photographerStatus?.message}
            </p>
            {selected && (
              <>
                <p className="metadata-preview">{metadataText || 'No metadata to copy'}</p>
                <CaptionedImageExport
                  key={selected.id}
                  photo={selected}
                  caption={metadataText}
                  saving={exporting}
                  onSavingChange={setExporting}
                />
              </>
            )}
          </section>
        </section>
      </section>
    </main>
  )
}

export default App
