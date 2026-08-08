/**
 * Journey'e özel palet — web `src/lib/journey/palette.ts` portu.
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

function mix(a: string, b: string, k: number): string {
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

export function eraLabelFromYear(year: JourneyYear, peakPlayCount: number): string {
  if (year.playCount > 0 && year.playCount === peakPlayCount) {
    return 'MAKSİMUM HACİM'
  }
  if (year.discoveryRate >= 0.6) {
    return 'KEŞİF PATLAMASI'
  }
  if (year.discoveryRate <= 0.25 && year.playCount >= 500) {
    return 'SADAKAT DÖNEMİ'
  }
  if (year.dominantShare >= 0.5 && year.genreLabel) {
    return `${year.genreLabel.toLocaleUpperCase('tr-TR')} DÖNEMİ`
  }
  return year.genreLabel ? year.genreLabel.toLocaleUpperCase('tr-TR') : ''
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
