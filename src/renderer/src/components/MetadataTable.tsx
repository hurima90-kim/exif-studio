import type { Photo } from '../../types/photo'

const modifiedDateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'medium'
})

function withUnit(value: number | null, unit: string): string | null {
  return value === null ? null : `${value} ${unit}`
}

export default function MetadataTable({ photo }: { photo: Photo }): React.JSX.Element {
  const { name, metadata } = photo
  const { fileSize, width, height } = metadata
  const rows: [label: string, value: string | number | null][] = [
    ['File name', name],
    ['File size', `${(fileSize / 1024).toFixed(2)} KB / ${(fileSize / 1024 ** 2).toFixed(2)} MB`],
    ['File type', metadata.fileType],
    ['Last modified', modifiedDateFormat.format(metadata.lastModified)],
    ['Image dimensions', width && height ? `${width} × ${height} px` : null],
    ['Camera make', metadata.cameraMake],
    ['Camera model', metadata.camera],
    ['Software', metadata.software],
    ['Date taken', metadata.dateTaken],
    ['Exposure time', withUnit(metadata.shutterSpeed, 's')],
    ['Aperture (f-number)', metadata.aperture === null ? null : `f/${metadata.aperture}`],
    ['ISO', metadata.iso],
    ['Focal length', withUnit(metadata.focalLength, 'mm')],
    ['Focal length (35mm equiv.)', withUnit(metadata.focalLength35mm, 'mm')],
    ['Aperture value (APEX)', metadata.apertureValue],
    ['Shutter speed value (APEX)', metadata.shutterSpeedValue],
    ['Exposure program', metadata.exposureProgram],
    ['Metering mode', metadata.meteringMode],
    ['White balance', metadata.whiteBalance],
    ['Flash', metadata.flash],
    ['Color space', metadata.colorSpace],
    ['Custom rendered', metadata.customRendered],
    ['Scene capture type', metadata.sceneCaptureType],
    ['Resolution unit', metadata.resolutionUnit],
    ['X resolution', metadata.xResolution],
    ['Y resolution', metadata.yResolution]
  ]

  return (
    <table className="metadata-table" aria-label="Photo metadata">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value === null || value === '' ? '—' : value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
