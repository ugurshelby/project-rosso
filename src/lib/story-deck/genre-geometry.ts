/**
 * Story-deck "Landmark Geometrik" yönü — her tür kendi soyut SVG geometrisini
 * + genre→palette gradyanını taşır (docs/design/tokens/colour-palettes.md ile
 * senkron gradyan çiftleri). Kaynak: Efendim'in onayladığı mockup (2026-07-11).
 *
 * Araştırma bağlantısı: "Scenery over Metrics" ilkesi (rosso-recap-module.md
 * §Araştırma Bulguları madde 5) — ham sayı yerine görsel landmark önceliği.
 */

export type GeometryKind = 'wave' | 'concentric' | 'mosaic' | 'sine'

export interface GenreGeometry {
  kind: GeometryKind
  gradientFrom: string
  gradientTo: string
  strokeColor: string
}

const DEFAULT_GEOMETRY: GenreGeometry = {
  kind: 'concentric',
  gradientFrom: '#1B3A6B',
  gradientTo: '#060C14',
  strokeColor: 'rgba(130,177,255,0.3)',
}

/** Anahtar eşleşmesi: dominant genre metni (serbest metin) → tanımlı stil. */
const GENRE_GEOMETRY_MAP: Record<string, GenreGeometry> = {
  indie: { kind: 'wave', gradientFrom: '#8B1A00', gradientTo: '#100200', strokeColor: 'rgba(255,140,100,0.35)' },
  'indie rock': { kind: 'wave', gradientFrom: '#8B1A00', gradientTo: '#100200', strokeColor: 'rgba(255,140,100,0.35)' },
  'indie pop': { kind: 'wave', gradientFrom: '#8B1A00', gradientTo: '#100200', strokeColor: 'rgba(255,140,100,0.35)' },
  electronic: { kind: 'concentric', gradientFrom: '#0033AA', gradientTo: '#00020F', strokeColor: 'rgba(130,177,255,0.4)' },
  elektronik: { kind: 'concentric', gradientFrom: '#0033AA', gradientTo: '#00020F', strokeColor: 'rgba(130,177,255,0.4)' },
  downtempo: { kind: 'concentric', gradientFrom: '#0033AA', gradientTo: '#00020F', strokeColor: 'rgba(130,177,255,0.4)' },
  'hip-hop': { kind: 'mosaic', gradientFrom: '#8a2020', gradientTo: '#1a0000', strokeColor: 'rgba(255,120,100,0.18)' },
  rap: { kind: 'mosaic', gradientFrom: '#8a2020', gradientTo: '#1a0000', strokeColor: 'rgba(255,120,100,0.18)' },
  trap: { kind: 'mosaic', gradientFrom: '#8a2020', gradientTo: '#1a0000', strokeColor: 'rgba(255,120,100,0.18)' },
  rock: { kind: 'sine', gradientFrom: '#3D00A8', gradientTo: '#0A0018', strokeColor: 'rgba(179,136,255,0.4)' },
  alternative: { kind: 'sine', gradientFrom: '#3D00A8', gradientTo: '#0A0018', strokeColor: 'rgba(179,136,255,0.4)' },
  alternatif: { kind: 'sine', gradientFrom: '#3D00A8', gradientTo: '#0A0018', strokeColor: 'rgba(179,136,255,0.4)' },
  pop: { kind: 'wave', gradientFrom: '#D2143A', gradientTo: '#3D0000', strokeColor: 'rgba(255,180,200,0.3)' },
  jazz: { kind: 'sine', gradientFrom: '#000080', gradientTo: '#171482', strokeColor: 'rgba(180,190,255,0.3)' },
  metal: { kind: 'mosaic', gradientFrom: '#1a0000', gradientTo: '#0d0000', strokeColor: 'rgba(220,220,220,0.2)' },
  classical: { kind: 'concentric', gradientFrom: '#A52A2A', gradientTo: '#1a0808', strokeColor: 'rgba(240,200,180,0.3)' },
  klasik: { kind: 'concentric', gradientFrom: '#A52A2A', gradientTo: '#1a0808', strokeColor: 'rgba(240,200,180,0.3)' },
  folk: { kind: 'wave', gradientFrom: '#8B3A00', gradientTo: '#1A0800', strokeColor: 'rgba(255,204,128,0.3)' },
  soul: { kind: 'sine', gradientFrom: '#6A0080', gradientTo: '#100018', strokeColor: 'rgba(234,128,252,0.3)' },
  'r&b': { kind: 'sine', gradientFrom: '#6A0080', gradientTo: '#100018', strokeColor: 'rgba(234,128,252,0.3)' },
  reggae: { kind: 'wave', gradientFrom: '#005500', gradientTo: '#001A00', strokeColor: 'rgba(105,240,174,0.3)' },
}

export function getGenreGeometry(genre: string | null | undefined): GenreGeometry {
  if (!genre) return DEFAULT_GEOMETRY
  const key = genre.trim().toLowerCase()
  return GENRE_GEOMETRY_MAP[key] ?? DEFAULT_GEOMETRY
}
