/**
 * Mood atmosfer renkleri — web + mobil ortak kaynak.
 * Mobil kopyası: `apps/mobile/src/lib/mood-tints.ts` (vitest senkron testi).
 * Otorite: docs/design/rosso-kimligi/renk-token-mimari.md §6
 */
export type MoodTintKey = 'gece3' | 'gecesurus' | 'gunduz' | 'sabah' | 'odak'

/** Triadik dağılımlı 5 sabit tint — kapağın baskın tonuyla uyumlu. */
export const MOOD_TINTS = {
  gece3: '#5b7ea6',
  gecesurus: '#ff5a8a',
  gunduz: '#ff7a2e',
  sabah: '#ffb877',
  odak: '#7fd3c4',
} as const satisfies Record<MoodTintKey, string>
