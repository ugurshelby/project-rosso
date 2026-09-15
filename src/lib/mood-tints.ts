/**
 * Mood atmosfer renkleri — web + mobil ortak kaynak.
 * Mobil kopyası: `mobile/src/lib/mood-tints.ts` (bağımsız dizin; senkron elle korunur).
 * Otorite: docs/design/rosso-kimligi/renk-token-mimari.md §6
 */
export type MoodTintKey =
  | 'gece3'
  | 'gecesurus'
  | 'gunduz'
  | 'sabah'
  | 'odak'
  | 'su_siralar'
  | 'dagittik_galiba'
  | 'takinti'
  | 'kesif'
  | 'arsiv'

/** Triadik dağılımlı sabit tint'ler — kapağın baskın tonuyla uyumlu.
 * 2026-08-11 (Efendim: mood kataloğu genişlesin) — `su_siralar` (canlı,
 * güncel — accent'e yakın mor) ve `dagittik_galiba` (soğuk, mesafeli mavi-gri,
 * `gece3`'ten AYRIŞIYOR çünkü ikisi de "sakin" ama biri gece biri hüzün).
 * 2026-08-11 gece oturumu — 10'a tamamlama: `takinti` (doygun kırmızı,
 * saplantılı tekrar), `kesif` (taze yeşil, yeni keşif), `arsiv` (soluk
 * kahve-gri, unutulmuş/tozlu — komşularından açıkça ayrışıyor). */
export const MOOD_TINTS = {
  gece3: '#5b7ea6',
  gecesurus: '#ff5a8a',
  gunduz: '#ff7a2e',
  sabah: '#ffb877',
  odak: '#7fd3c4',
  su_siralar: '#a78bfa',
  dagittik_galiba: '#6b7280',
  takinti: '#e0475a',
  kesif: '#4ade80',
  arsiv: '#a89686',
} as const satisfies Record<MoodTintKey, string>
