import { X } from 'lucide-react'
import { memo, type KeyboardEvent } from 'react'

import { Button } from '@/components/ui/button'
import type { Photo } from '../../types/photo'
import PhotoDropzone from './PhotoDropzone'

interface PhotoActions {
  onSelect: (id: string) => void
  onRemove: (photo: Photo) => void
}

interface GalleryProps extends PhotoActions {
  photos: Photo[]
  selectedId: string | null
  onImport: (photos: Photo[], selectFirst: boolean) => void
}

const PhotoRow = memo(function PhotoRow({
  photo,
  selected,
  onSelect,
  onRemove
}: PhotoActions & { photo: Photo; selected: boolean }): React.JSX.Element {
  return (
    <li className="thumbnail-item" data-photo-id={photo.id}>
      <button
        type="button"
        className={selected ? 'photo-card selected' : 'photo-card'}
        aria-pressed={selected}
        onClick={() => onSelect(photo.id)}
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
        onClick={() => onRemove(photo)}
      >
        <X size={14} aria-hidden="true" />
      </Button>
    </li>
  )
})

const PhotoGallery = memo(function PhotoGallery({
  photos,
  selectedId,
  onImport,
  onSelect,
  onRemove
}: GalleryProps): React.JSX.Element {
  function navigatePhotos(event: KeyboardEvent<HTMLUListElement>): void {
    const { key, target } = event
    if (key !== 'ArrowUp' && key !== 'ArrowDown') return
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (!(target instanceof HTMLElement)) return

    const item = target.closest('li')
    if (item?.parentElement !== event.currentTarget) return
    event.preventDefault()
    const next = key === 'ArrowUp' ? item.previousElementSibling : item.nextElementSibling
    if (!(next instanceof HTMLElement) || !next.dataset.photoId) return

    onSelect(next.dataset.photoId)
    next.querySelector<HTMLButtonElement>('.photo-card')?.focus()
  }

  return (
    <aside className="photos-pane" aria-labelledby="photos-heading">
      <h2 id="photos-heading" className="photos-heading">
        Photos <span>· {photos.length}</span>
      </h2>
      <PhotoDropzone onImport={onImport} />

      <ul className="photo-list" aria-label="Photo list" onKeyDown={navigatePhotos}>
        {photos.map((photo) => (
          <PhotoRow
            key={photo.id}
            photo={photo}
            selected={photo.id === selectedId}
            onSelect={onSelect}
            onRemove={onRemove}
          />
        ))}
      </ul>
    </aside>
  )
})

export default PhotoGallery
