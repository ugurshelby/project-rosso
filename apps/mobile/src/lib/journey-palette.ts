/**
 * Journey'e özel palet — web `src/lib/journey/palette.ts` portu.
 * Konum iskelet, veri karakter (yoğunluk, keşif sıcaklığı, tür dağılımı).
 */

import type { JourneyYear } from './journey-types'

export interface JourneyYearColors {
  from: string
  to: string
  accent: string
  accentFg: string
  era: string
}

interface Stop {
  t: number
  from: string
  to: string
  accent: string
}

const STOPS: Stop[] = [
  { t: 0.0, from: '#0B1020', to: '#05060D', accent: '#3F4A6B' },
  { t: 0.28, from: '#2A1246', to: '#0A0616', accent: '#6D3FD4' },
  { t: 0.55, from: '#7A1030', to: '#1A0208', accent: '#C21E4B' },
  { t: 0.78, from: '#6B2E12', to: '#150803', accent: '#B4531A' },
  { t: 1.0, from: '#123A38', to: '#04100F', accent: '#0F766E' },
]

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (n: number) => Math.round(Math.max(0, Math.min(255, n)))
    .toString(16)
    .padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

export function mix(a: string, b: string, k: number): string {
  const [r1, g1, b1] = hexToRgb(a)
  const [r2, g2, b2] = hexToRgb(b)
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k)
}

export function blendJourneyYearColors(
  continuousIndex: number,
  palettes: readonly JourneyYearColors[],
): JourneyYearColors {
  if (palettes.length === 0) {
    return getJourneyYearColors(0, 1)
  }
  if (palettes.length === 1) {
    return palettes[0]!
  }

  const clamped = Math.max(0, Math.min(palettes.length - 1, continuousIndex))
  const lo = Math.floor(clamped)
  const hi = Math.ceil(clamped)
  const k = clamped - lo
  const a = palettes[lo]!
  const b = palettes[hi]!

  if (lo === hi || k === 0) return a

  return {
    from: mix(a.from, b.from, k),
    to: mix(a.to, b.to, k),
    accent: mix(a.accent, b.accent, k),
    accentFg: '#FFFFFF',
    era: '',
  }
}

export function getJourneyYearColors(index: number, total: number): JourneyYearColors {
  const t = total <= 1 ? 0.55 : Math.max(0, Math.min(1, index / (total - 1)))

  let lo = STOPS[0]!
  let hi = STOPS[STOPS.length - 1]!
  for (let i = 0; i < STOPS.length - 1; i++) {
    const a = STOPS[i]!
    const b = STOPS[i + 1]!
    if (t >= a.t && t <= b.t) {
      lo = a
      hi = b
      break
    }
  }

  const span = hi.t - lo.t
  const k = span === 0 ? 0 : (t - lo.t) / span

  return {
    from: mix(lo.from, hi.from, k),
    to: mix(lo.to, hi.to, k),
    accent: mix(lo.accent, hi.accent, k),
    accentFg: '#FFFFFF',
    era: '',
  }
}

/** Bir yılın karakterini besleyen normalize sinyaller (0..1). */
export interface YearCharacter {
  /** playCount / en yüksek playCount — 0..1 */
  intensity: number
  /** discoveryRate — 0..1 (yüksek = yeniye açık) */
  discovery: number
  /** genreVariety normalize — 0..1 (yüksek = dağınık) */
  spread: number
}

/** Bir rengin algısal parlaklığı (0..1) — WCAG relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Rengi hedef parlaklık bandına çeker (WCAG AA >= 4.5:1 için).
 */
export function clampLuminance(hex: string, min: number, max: number): string {
  const l = luminance(hex)
  if (l >= min && l <= max) return hex
  const target = l < min ? '#FFFFFF' : '#000000'
  let k = 0
  let out = hex
  while (k < 0.9) {
    k += 0.05
    out = mix(hex, target, k)
    const lo = luminance(out)
    if (lo >= min && lo <= max) break
  }
  return out
}

/**
 * Yılın karakterini konum rengine bindirir (recap-journey-design.md §10.1).
 * Sıcaklık (keşif) + Doygunluk (yoğunluk) + WCAG parlaklık kelepçesi.
 */
export function applyYearCharacter(
  base: JourneyYearColors,
  ch: YearCharacter,
): JourneyYearColors {
  // 1. Sıcaklık — Keşif ekseni
  const HORIZON = '#4C7BD9' // Uzak ufuk mavisi (yüksek keşif)
  const EMBER = '#D98A3C' // Sıcak amber (tanıdıklık/oda ışığı)
  const warmK = (ch.discovery - 0.5) * 0.44
  const tint = warmK >= 0 ? HORIZON : EMBER
  const tintAmount = Math.abs(warmK)

  let from = mix(base.from, tint, tintAmount * 0.75)
  let to = mix(base.to, tint, tintAmount * 0.35)
  let accent = mix(base.accent, tint, tintAmount)

  // 2. Yoğunluk — Dinleme gücü
  const dim = (1 - ch.intensity) * 0.45
  from = mix(from, '#000000', dim * 0.55)
  to = mix(to, '#000000', dim * 0.35)
  accent = ch.intensity > 0.85 ? mix(accent, '#FFFFFF', 0.12) : mix(accent, '#000000', dim * 0.3)

  // 3. Parlaklık kelepçesi (WCAG AA beyaz metin için)
  accent = clampLuminance(accent, 0.05, 0.17)

  return { from, to, accent, accentFg: '#FFFFFF', era: base.era }
}

/** Yılın gradyan açısı — dağınıklıktan türer (155°..215°). */
export function characterAngle(spread: number): number {
  return Math.round(155 + spread * 60)
}

/** Yılın ışık odağının yatay konumu (%30..%70). */
export function characterFocusX(discovery: number): number {
  return Math.round(30 + discovery * 40)
}

export function eraLabelFromYear(year: JourneyYear, peakPlayCount: number): string {
  if (year.playCount > 0 && year.playCount === peakPlayCount) {
    return 'PEAK VOLUME'
  }
  if (year.discoveryRate >= 0.6) {
    return 'DISCOVERY SURGE'
  }
  if (year.discoveryRate <= 0.25 && year.playCount >= 500) {
    return 'LOYALTY ERA'
  }
  if (year.dominantShare >= 0.5 && year.genreLabel) {
    return `${year.genreLabel.toLocaleUpperCase('en-US')} ERA`
  }
  return year.genreLabel ? year.genreLabel.toLocaleUpperCase('en-US') : ''
}

/**
 * Yıl paletlerinden Reanimated `interpolateColor` girdisi üretir.
 */
export function journeyColorInterpolationInput(
  palettes: readonly JourneyYearColors[],
  channel: 'from' | 'to' | 'accent',
): { inputRange: number[]; outputRange: string[] } {
  const inputRange = palettes.map((_, i) => i)
  const outputRange = palettes.map((p) => p[channel])
  return { inputRange, outputRange }
}
