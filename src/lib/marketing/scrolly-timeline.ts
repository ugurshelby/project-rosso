/**
 * Scroll progress (0→1) → katman değerleri. Doğrusal scrub; snap yok.
 */

export const SCRUB_DEPTH = {
  visual: 22,
  copy: 12,
  orb: 40,
} as const

export function timelineIndex(progress: number, steps: number): number {
  return progress * steps
}

/** Sahne i için 0→1 görünürlük — komşu sahnelerle sürekli crossfade. */
export function scenePresence(progress: number, index: number, steps: number): number {
  const t = timelineIndex(progress, steps)
  return Math.max(0, 1 - Math.abs(t - index))
}

/** scenePresence + smoothstep — scroll geçişlerinde daha yumuşak crossfade. */
export function smoothScenePresence(progress: number, index: number, steps: number): number {
  const raw = scenePresence(progress, index, steps)
  return raw * raw * (3 - 2 * raw)
}

/** Yakın sahneleri önceden mount etmek için (performans). */
export function sceneMountWindow(progress: number, index: number, steps: number, radius = 1): boolean {
  const center = timelineIndex(progress, steps)
  return Math.abs(center - index) <= radius + 0.35
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export type LayerMotion = {
  presence: number
  opacity: number
  y: number
  scale: number
  x: number
}

export function layerMotion(
  progress: number,
  index: number,
  steps: number,
  depth: number,
  yLift = 32,
): LayerMotion {
  const presence = scenePresence(progress, index, steps)
  const drift = timelineIndex(progress, steps) - index

  return {
    presence,
    opacity: presence,
    y: lerp(yLift, 0, presence) + drift * depth * 0.22,
    scale: lerp(0.93, 1, presence),
    x: drift * depth * 0.45,
  }
}

type Rgb = readonly [number, number, number]

const HEX_CACHE = new Map<string, Rgb>()

function parseHex(hex: string): Rgb {
  const cached = HEX_CACHE.get(hex)
  if (cached) return cached
  const h = hex.replace('#', '')
  const rgb: Rgb = [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ]
  HEX_CACHE.set(hex, rgb)
  return rgb
}

export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHex(a)
  const [r2, g2, b2] = parseHex(b)
  const r = Math.round(lerp(r1, r2, t))
  const g = Math.round(lerp(g1, g2, t))
  const bl = Math.round(lerp(b1, b2, t))
  return `rgb(${r} ${g} ${bl})`
}

export function canvasBackground(progress: number, stops: readonly string[]): string {
  const steps = stops.length - 1
  if (steps <= 0) return stops[0] ?? '#0a0f0d'
  const t = timelineIndex(progress, steps)
  const i = Math.min(steps - 1, Math.floor(t))
  return mixHex(stops[i]!, stops[i + 1]!, t - i)
}

export function accentAtProgress(progress: number, accents: readonly string[]): string {
  const steps = accents.length - 1
  if (steps <= 0) return accents[0] ?? '#f59e0b'
  const t = timelineIndex(progress, steps)
  const i = Math.min(steps - 1, Math.floor(t))
  return mixHex(accents[i]!, accents[i + 1]!, t - i)
}

export function activeSceneIndex(progress: number, steps: number): number {
  const t = timelineIndex(progress, steps)
  return Math.min(steps, Math.max(0, Math.round(t)))
}

export function badgeLabelAtProgress(
  progress: number,
  labels: readonly string[],
  steps: number,
): string {
  const t = timelineIndex(progress, steps)
  const i = Math.min(labels.length - 1, Math.max(0, Math.round(t)))
  return labels[i] ?? labels[0] ?? ''
}
