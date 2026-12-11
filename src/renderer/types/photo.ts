export interface PhotoMetadata {
  fileSize: number
  fileType: string
  lastModified: number
  width: number | null
  height: number | null
  cameraMake: string | null
  camera: string | null
  software: string | null
  dateTaken: string | null
  focalLength: number | null
  focalLength35mm: number | null
  aperture: number | null
  iso: number | null
  shutterSpeed: number | null
  apertureValue: number | null
  shutterSpeedValue: number | null
  exposureProgram: string | number | null
  meteringMode: string | number | null
  whiteBalance: string | number | null
  flash: string | number | null
  colorSpace: string | number | null
  customRendered: string | number | null
  sceneCaptureType: string | number | null
  resolutionUnit: number | null
  xResolution: number | null
  yResolution: number | null
  author: string | null
}

export interface Photo {
  id: string
  name: string
  file: File
  thumbnailUrl: string | null
  metadata: PhotoMetadata
}
