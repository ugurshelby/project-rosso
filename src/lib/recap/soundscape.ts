/** Ses manzarası kartı — sunum katmanı yardımcıları (veri sözleşmesi değişmez). */

export const SOUNDSCAPE_TICK_HOURS = [0, 6, 12, 18, 23] as const

export function normalizeSoundscapeHourly(hourly: number[]): number[] {
  return Array.from({ length: 24 }, (_, i) => Math.max(0, hourly[i] ?? 0))
}

export function soundscapeHourLabel(h: number): string {
  return `${String(((h % 24) + 24) % 24).padStart(2, '0')}:00`
}

export function soundscapeAtmosphereLabel(peak: number): string {
  if (peak >= 0 && peak < 5) return 'GECE YARISI SESSİZLİĞİ'
  if (peak >= 5 && peak < 8) return 'ŞAFAK VAKTİ'
  if (peak >= 8 && peak < 12) return 'SABAH RİTMİ'
  if (peak >= 12 && peak < 17) return 'ÖĞLEDEN SONRA AKIŞI'
  if (peak >= 17 && peak < 21) return 'GÜN BATIMI'
  return 'GECE NÖBETİ'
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
