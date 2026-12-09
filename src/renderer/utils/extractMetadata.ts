import * as exifr from 'exifr'
import type { PhotoMetadata } from '../types/photo'

export async function extractMetadata(file: File): Promise<PhotoMetadata> {
  const exif = await exifr.parse(file, {
    tiff: true,
    ifd0: { translateValues: false },
    exif: true,
    xmp: true,
    reviveValues: false,
    pick: [
      'ImageWidth',
      'ImageHeight',
      'ExifImageWidth',
      'ExifImageHeight',
      'Make',
      'Model',
      'Software',
      'DateTimeOriginal',
      'FocalLength',
      'FocalLengthIn35mmFormat',
      'FNumber',
      'ISO',
      'ExposureTime',
      'ApertureValue',
      'ShutterSpeedValue',
      'ExposureProgram',
      'MeteringMode',
      'WhiteBalance',
      'Flash',
      'ColorSpace',
      'CustomRendered',
      'SceneCaptureType',
      'ResolutionUnit',
      'XResolution',
      'YResolution',
      'Artist',
      'Creator'
    ]
  })

  const creator = exif?.Artist ?? exif?.Creator
  let width = exif?.ExifImageWidth || exif?.ImageWidth || null
  let height = exif?.ExifImageHeight || exif?.ImageHeight || null

  if (!width || !height) {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'none' }).catch(() => null)
    if (bitmap) {
      width = bitmap.width
      height = bitmap.height
      bitmap.close()
    }
  }

  return {
    fileSize: file.size,
    fileType: file.type,
    lastModified: file.lastModified,
    width,
    height,
    cameraMake: exif?.Make ?? null,
    camera: exif?.Model ?? null,
    software: exif?.Software ?? null,
    dateTaken: exif?.DateTimeOriginal ?? null,
    focalLength: exif?.FocalLength ?? null,
    focalLength35mm: exif?.FocalLengthIn35mmFormat ?? null,
    aperture: exif?.FNumber ?? null,
    iso: exif?.ISO ?? null,
    shutterSpeed: exif?.ExposureTime ?? null,
    apertureValue: exif?.ApertureValue ?? null,
    shutterSpeedValue: exif?.ShutterSpeedValue ?? null,
    exposureProgram: exif?.ExposureProgram ?? null,
    meteringMode: exif?.MeteringMode ?? null,
    whiteBalance: exif?.WhiteBalance ?? null,
    flash: exif?.Flash ?? null,
    colorSpace: exif?.ColorSpace ?? null,
    customRendered: exif?.CustomRendered ?? null,
    sceneCaptureType: exif?.SceneCaptureType ?? null,
    resolutionUnit: exif?.ResolutionUnit ?? null,
    xResolution: exif?.XResolution ?? null,
    yResolution: exif?.YResolution ?? null,
    author: Array.isArray(creator)
      ? creator.join(', ')
      : typeof creator === 'string'
        ? creator
        : null
  }
}
