import { getGenreGeometry, type GeometryKind, type GenreGeometry } from '@/lib/story-deck/genre-geometry'
import styles from './story-deck.module.css'

interface GenreGeometryFieldProps {
  genre: string | null | undefined
  /**
   * Kart kimliği — yalnızca KOMPOZİSYON (odak noktası + şekil türü) belirler,
   * renk artık HER ZAMAN dominant türden gelir (2026-07-14, Efendim: "hâlâ
   * eski sabit arka plan renkleri var" — VARIANT_GEOMETRY sabit renk ailesi
   * kaldırıldı). Plan §6.1: "her kart, dönemin N'inci en baskın türünün
   * paletini taşır" — bu artık kartların KENDİ arka planında da geçerli,
   * önceden yalnız desktop ambient glow'da uygulanıyordu.
   */
  variant?: 'cover' | 'volume' | 'top' | 'genre' | 'closing'
  /** Şekil katmanını tamamen gizler (veri görselleştirmenin öne çıktığı kartlarda). */
  muted?: boolean
}

/** Kart başına farklı gradyan geometrisi — aynı palet, farklı sahne. */
const FIELD_GEOMETRY: Record<
  NonNullable<GenreGeometryFieldProps['variant']>,
  { cx: string; cy: string; r: string; shapeOpacity: number }
> = {
  cover: { cx: '20%', cy: '12%', r: '105%', shapeOpacity: 0.9 },
  volume: { cx: '85%', cy: '80%', r: '95%', shapeOpacity: 0.35 },
  top: { cx: '50%', cy: '110%', r: '110%', shapeOpacity: 0.28 },
  genre: { cx: '78%', cy: '18%', r: '100%', shapeOpacity: 1 },
  closing: { cx: '50%', cy: '42%', r: '80%', shapeOpacity: 0.55 },
}

/** Kart tipine sabit SVG şekil türü (renkten bağımsız) — 5 kart aynı türde
 * bile olsa kompozisyon çeşitlenir, monotonluk olmaz. */
const VARIANT_SHAPE: Record<NonNullable<GenreGeometryFieldProps['variant']>, GeometryKind> = {
  cover: 'concentric',
  volume: 'concentric',
  top: 'wave',
  genre: 'sine',
  closing: 'mosaic',
}

/** Story-deck kart arka planı: renk HER ZAMAN dominant türden, şekil karta göre. */
export function GenreGeometryField({
  genre,
  variant = 'cover',
  muted = false,
}: GenreGeometryFieldProps) {
  const genreGeo = getGenreGeometry(genre)
  const geo: GenreGeometry = { ...genreGeo, kind: VARIANT_SHAPE[variant] }
  const field = FIELD_GEOMETRY[variant]
  const uid = `${geo.kind}-${variant}-${geo.gradientFrom.replace('#', '')}`

  return (
    <div className={styles.geoField} aria-hidden="true">
      <svg viewBox="0 0 260 462" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={`sdgeo-${uid}`} cx={field.cx} cy={field.cy} r={field.r}>
            <stop offset="0%" stopColor={geo.gradientFrom} />
            <stop offset="100%" stopColor={geo.gradientTo} />
          </radialGradient>
          {/* Alt kenarda derinlik: metnin oturduğu yeri koyulaştırır → kontrast (WCAG). */}
          <linearGradient id={`sdveil-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="45%" stopColor="#000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000" stopOpacity="0.55" />
          </linearGradient>
        </defs>
        <rect width="260" height="462" fill={`url(#sdgeo-${uid})`} />
        {!muted && (
          <g opacity={field.shapeOpacity}>
            <GeometryShape kind={geo.kind} stroke={geo.strokeColor} />
          </g>
        )}
        <rect width="260" height="462" fill={`url(#sdveil-${uid})`} />
      </svg>
    </div>
  )
}

function GeometryShape({ kind, stroke }: { kind: GeometryKind; stroke: string }) {
  switch (kind) {
    case 'wave':
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.5">
          <path d="M0,100 C60,60 200,60 260,100" />
          <path d="M0,160 C60,120 200,120 260,160" />
          <path d="M0,220 C60,180 200,180 260,220" />
          <path d="M0,280 C60,240 200,240 260,280" />
          <path d="M0,340 C60,300 200,300 260,340" />
        </g>
      )
    case 'concentric':
      return (
        <g stroke={stroke} fill="none" strokeWidth="1.2">
          <circle cx="130" cy="180" r="30" />
          <circle cx="130" cy="180" r="55" />
          <circle cx="130" cy="180" r="80" />
          <circle cx="130" cy="180" r="105" />
          <circle cx="130" cy="180" r="130" />
        </g>
      )
    case 'mosaic':
      return (
        <g fill={stroke}>
          <rect x="20" y="60" width="40" height="40" rx="4" />
          <rect x="90" y="140" width="60" height="60" rx="4" />
          <rect x="180" y="90" width="30" height="30" rx="4" />
          <rect x="40" y="260" width="50" height="50" rx="4" />
          <rect x="150" y="300" width="70" height="70" rx="4" />
          <rect x="10" y="380" width="35" height="35" rx="4" />
        </g>
      )
    case 'sine':
      return (
        <g stroke={stroke} fill="none" strokeWidth="1">
          <path d="M0,231 Q65,180 130,231 T260,231" />
          <path d="M0,201 Q65,150 130,201 T260,201" />
          <path d="M0,261 Q65,210 130,261 T260,261" />
          <path d="M0,171 Q65,120 130,171 T260,171" />
          <path d="M0,291 Q65,240 130,291 T260,291" />
        </g>
      )
  }
}
