/**
 * Rosso mobil tema token'ları — TEK PALET: Deep Violet.
 *
 * design.md §3: web ile AYNI palet token'ları — tasarım sistemi ortak, arayüz
 * kodu platforma özel (karar-8). Değerler web `globals.css` Deep Violet
 * paletinden birebir alındı. Palet seçici YOK (2026-08-01: web'de de kaldırıldı).
 *
 * Dark-first: saf siyah (#000) DEĞİL. Nötr griler kasıtlı olarak morun içine
 * hafifçe kaydırılmış — #09090B / #18181B gibi nötr karşılıklarıyla DEĞİŞTİRME.
 */

export const colors = {
  bg: '#0A0910',
  bgElevated: '#16141F',
  bgSunken: '#06050C',
  border: '#2A2637',
  borderStrong: '#3A3550',
  surface: '#16141F',
  surfaceHi: '#1F1C2C',
  accent: '#7C5CFF',
  accentHover: '#9D84FF',
  accentFg: '#FFFFFF',
  accentSubtle: 'rgba(124, 92, 255, 0.18)',
  textPrimary: '#F4F4F5',
  textSecondary: '#A5A0B5',
  textTertiary: '#6E6980',
  navBg: '#0C0B13',
  navBorder: '#211E2D',
  success: '#10B981',
  error: '#EF4444',
} as const

/**
 * Veri yoğunluğu rampası — grafik, ısı haritası, bar (design.md §3.6).
 * Tek renkli grafikler bu rampayı kullanır.
 */
export const dataRamp = [
  'rgba(124, 92, 255, 0.85)',
  'rgba(124, 92, 255, 0.62)',
  'rgba(124, 92, 255, 0.42)',
  'rgba(124, 92, 255, 0.26)',
  'rgba(124, 92, 255, 0.14)',
] as const

/**
 * Veri görselleştirmede kategori renkleri. Kart zeminine, butona veya
 * navigasyona TAŞINMAZ — yalnız bar, yüzde ve tür etiketinde (design.md §3.6).
 */
export const categoryColors = {
  hiphop: '#8B5CF6',
  pop: '#F59E0B',
  alternatif: '#10B981',
  rock: '#3B82F6',
  elektronik: '#EC4899',
  rnb: '#84CC16',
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
