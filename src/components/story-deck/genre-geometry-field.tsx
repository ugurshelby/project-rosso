import { getGenreGeometry, type GeometryKind } from '@/lib/story-deck/genre-geometry'
import styles from './story-deck.module.css'

interface GenreGeometryFieldProps {
  genre: string | null | undefined
}

/** Story-deck kart arka planı: tür-bazlı soyut geometri + gradyan (Landmark Geometrik yön). */
export function GenreGeometryField({ genre }: GenreGeometryFieldProps) {
  const geo = getGenreGeometry(genre)
  const gradId = `sdgeo-${geo.kind}-${geo.gradientFrom.replace('#', '')}`

  return (
    <div className={styles.geoField} aria-hidden="true">
      <svg viewBox="0 0 260 462" preserveAspectRatio="xMidYMid slice">
        <defs>
          <radialGradient id={gradId} cx="30%" cy="20%" r="90%">
            <stop offset="0%" stopColor={geo.gradientFrom} />
            <stop offset="100%" stopColor={geo.gradientTo} />
          </radialGradient>
        </defs>
        <rect width="260" height="462" fill={`url(#${gradId})`} />
        <GeometryShape kind={geo.kind} stroke={geo.strokeColor} />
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
