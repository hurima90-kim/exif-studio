import type { PhotoMetadata } from '../types/photo'

export function formatShutterSpeed(value: number | null): string {
  if (value === null || value <= 0) return '-'

  if (value >= 1) {
    return `${Number(value.toFixed(2))}s`
  }

  return `1/${Math.round(1 / value)}s`
}

export function formatMetadataCaption(metadata: PhotoMetadata, photographer: string): string {
  const { camera, focalLength, aperture, iso, shutterSpeed } = metadata
  const author = photographer.trim()

  return [
    camera?.trim(),
    focalLength ? `${focalLength}mm` : null,
    aperture ? `f/${aperture}` : null,
    iso ? `ISO ${iso}` : null,
    shutterSpeed !== null && shutterSpeed > 0 ? formatShutterSpeed(shutterSpeed) : null,
    author ? `by ${author}` : null
  ]
    .filter(Boolean)
    .join(' · ')
}
