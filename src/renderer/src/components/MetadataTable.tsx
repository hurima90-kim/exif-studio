import { ChevronRight } from 'lucide-react'

import type { Photo } from '../../types/photo'
import { formatShutterSpeed } from '../../utils/formatMetadata'

const modifiedDateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'medium'
})

type MetadataRow = [label: string, value: string | number | null]

function withUnit(value: number | null, unit: string): string | null {
  return value === null ? null : `${value} ${unit}`
}

export default function MetadataTable({ photo }: { photo: Photo }): React.JSX.Element {
  const { name, metadata } = photo
  const { fileSize, width, height } = metadata
  const fileRows: MetadataRow[] = [
    ['File name', name],
    ['File size', `${(fileSize / 1024).toFixed(2)} KB / ${(fileSize / 1024 ** 2).toFixed(2)} MB`],
    ['File type', metadata.fileType],
    ['Last modified', modifiedDateFormat.format(metadata.lastModified)],
    ['Image dimensions', width && height ? `${width} × ${height} px` : null]
  ]
  const captureRows: MetadataRow[] = [
    ['Camera model', metadata.camera],
    ['Focal length', withUnit(metadata.focalLength, 'mm')],
    ['Aperture (f-number)', metadata.aperture === null ? null : `f/${metadata.aperture}`],
    ['ISO', metadata.iso],
    ['Shutter speed', metadata.shutterSpeed ? formatShutterSpeed(metadata.shutterSpeed) : null]
  ]
  const extraRows: MetadataRow[] = [
    ['Camera make', metadata.cameraMake],
    ['Date taken', metadata.dateTaken],
    ['Exposure time', withUnit(metadata.shutterSpeed, 's')],
    ['Exposure program', metadata.exposureProgram],
    ['Metering mode', metadata.meteringMode],
    ['Flash', metadata.flash],
    ['Focal length (35mm equiv.)', withUnit(metadata.focalLength35mm, 'mm')],
    ['Aperture value (APEX)', metadata.apertureValue],
    ['Shutter speed value (APEX)', metadata.shutterSpeedValue],
    ['Software', metadata.software],
    ['White balance', metadata.whiteBalance],
    ['Color space', metadata.colorSpace],
    ['Custom rendered', metadata.customRendered],
    ['Scene capture type', metadata.sceneCaptureType],
    ['Resolution unit', metadata.resolutionUnit],
    ['X resolution', metadata.xResolution],
    ['Y resolution', metadata.yResolution]
  ]

  return (
    <div className="metadata-groups">
      <MetadataGroup title="Camera & capture" rows={captureRows} initiallyOpen />
      <MetadataGroup title="File & dimensions" rows={fileRows} />
      <MetadataGroup title="Color & other EXIF" rows={extraRows} />
    </div>
  )
}

function MetadataGroup({
  title,
  rows,
  initiallyOpen = true
}: {
  title: string
  rows: MetadataRow[]
  initiallyOpen?: boolean
}): React.JSX.Element {
  return (
    <details className="metadata-group" open={initiallyOpen}>
      <summary>
        <ChevronRight aria-hidden="true" />
        {title}
      </summary>
      <table className="metadata-table" aria-label={title}>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value === null || value === '' ? '—' : value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}
