export interface PhotoMetadata {
  camera: string | null
  focalLength: number | null
  focalLength35mm: number | null
  aperture: number | null
  iso: number | null
  shutterSpeed: number | null
  author: string | null
}

export interface Photo {
  id: string
  name: string
  preview: string
  metadata: PhotoMetadata
}
