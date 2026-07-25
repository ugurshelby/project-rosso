/**
 * Rosso mobil tema token'ları.
 *
 * design.md §3: web ile AYNI palet token'ları — tasarım sistemi ortak, arayüz
 * kodu platforma özel (karar-8). Değerler web `globals.css` Amber Dark (palette-v1)
 * paletinden birebir alındı; mobil V1 tek palet (Amber Dark, dark-first) ile başlar,
 * palet seçici sonraki faz.
 *
 * Dark-first (design.md §3): saf siyah (#000) DEĞİL — --color-bg tonu korunur.
 */

export const colors = {
  bg: '#080808',
  bgElevated: '#252521',
  bgSunken: '#030303',
  border: '#383831',
  borderStrong: '#4E4E46',
  accent: '#F59E0B',
  accentHover: '#D97706',
  accentFg: '#3D1F00',
  accentSubtle: 'rgba(245, 158, 11, 0.15)',
  textPrimary: '#FAFAF8',
  textSecondary: '#B5AEA2',
  textTertiary: '#7A736C',
  navBg: '#0B0B0A',
  navBorder: '#242420',
  success: '#10B981',
  error: '#EF4444',
} as const

/** 8pt spacing ölçeği (web ile aynı). */
export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  16: 64,
} as const

export const radius = {
  sm: 6,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const

/** design.md §4: minimum dokunulabilir metin 14px. */
export const fontSize = {
  xs: 12, // yalnız etiket/eyebrow (gövde DEĞİL)
  sm: 14, // minimum gövde
  base: 16,
  lg: 18,
  xl: 22,
  '2xl': 28,
  '3xl': 36,
  display: 48,
} as const

/** design.md §6: dokunma hedefi min 44×44pt, liste satırı min 56px, buton min 48px. */
export const sizing = {
  touchTarget: 44,
  listRow: 56,
  buttonHeight: 48,
} as const

/** design.md §8: geçiş süreleri web'den bir tık kısa (200-250ms). */
export const motion = {
  fast: 180,
  base: 220,
  spring: { stiffness: 380, damping: 34 },
} as const
