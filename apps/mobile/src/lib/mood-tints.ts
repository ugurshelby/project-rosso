/**
 * Mood atmosfer renkleri — mobil kopyası.
 * Web otoritesi: `src/lib/mood-tints.ts` — değişiklik iki dosyada birlikte;
 * `src/lib/mood-tints-sync.test.ts` senkronu doğrular.
 */
export type MoodTintKey = 'gece3' | 'gecesurus' | 'gunduz' | 'sabah' | 'odak'

export const MOOD_TINTS = {
  gece3: '#5b7ea6',
  gecesurus: '#ff5a8a',
  gunduz: '#ff7a2e',
  sabah: '#ffb877',
  odak: '#7fd3c4',
} as const satisfies Record<MoodTintKey, string>
