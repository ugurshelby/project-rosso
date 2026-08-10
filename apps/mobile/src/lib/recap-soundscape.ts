/** Ses manzarası kartı — mobil sunum yardımcıları. */

export const SOUNDSCAPE_TICK_HOURS = [0, 6, 12, 18, 23] as const

export function normalizeSoundscapeHourly(hourly: number[]): number[] {
  return Array.from({ length: 24 }, (_, i) => Math.max(0, hourly[i] ?? 0))
}

export function soundscapeHourLabel(h: number): string {
  return `${String(((h % 24) + 24) % 24).padStart(2, '0')}:00`
}

export function soundscapeAtmosphereLabel(peak: number): string {
  if (peak >= 0 && peak < 5) return 'MIDNIGHT REVERB'
  if (peak >= 5 && peak < 8) return 'DAWN BREAK'
  if (peak >= 8 && peak < 12) return 'MORNING STATIC'
  if (peak >= 12 && peak < 17) return 'AFTERNOON DRIFT'
  if (peak >= 17 && peak < 21) return 'GOLDEN HOUR'
  return 'NIGHT SHIFT'
}

export function soundscapePeakRange(peakHour: number): { start: string; end: string } {
  const peak = ((peakHour % 24) + 24) % 24
  return {
    start: soundscapeHourLabel(peak - 1),
    end: soundscapeHourLabel(peak + 1),
  }
}

export function soundscapeTickPosition(hour: number): number {
  return ((hour + 0.5) / 24) * 100
}

export function soundscapeBarMetrics(width: number, horizontalPad: number, gap = 1) {
  const chartWidth = Math.max(width - horizontalPad * 2, 240)
  const barWidth = Math.max((chartWidth - gap * 23) / 24, 2)
  return { chartWidth, barWidth, gap }
}

export function soundscapePeakMarkerLeft(
  peak: number,
  horizontalPad: number,
  barWidth: number,
  gap: number,
): number {
  return horizontalPad + barWidth * (peak + 0.5) + gap * peak
}
