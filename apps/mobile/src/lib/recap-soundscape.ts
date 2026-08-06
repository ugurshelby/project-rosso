/** Ses manzarası kartı — saat etiketi ve atmosfer adı (web soundscape-card). */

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
