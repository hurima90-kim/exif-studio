export function formatShutterSpeed(value: number | null): string {
  if (value === null || value <= 0) return '-'

  if (value >= 1) {
    return `${Number(value.toFixed(2))}s`
  }

  return `1/${Math.round(1 / value)}s`
}
