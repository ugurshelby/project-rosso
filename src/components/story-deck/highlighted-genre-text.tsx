import { getGenreColor } from '@/lib/genre-colors'
import type { TextSegment } from '@/lib/recap/yearly-narratives'

export type { TextSegment }

interface HighlightedGenreTextProps {
  segments: TextSegment[]
  className?: string
}

/**
 * Recap anlatı cümlelerinde geçen tür adlarını ve sayısal değerleri
 * vurgular. Tür rengi `getGenreColor` ile Taste sayfasıyla tutarlı kalır
 * (Efendim, 2026-07-18: "aynı tür her yerde aynı renk").
 */
export function HighlightedGenreText({ segments, className }: HighlightedGenreTextProps) {
  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.type === 'genre') {
          return (
            <span key={i} style={{ color: getGenreColor(seg.value), fontWeight: 700 }}>
              {seg.value}
            </span>
          )
        }
        if (seg.type === 'number') {
          return <strong key={i}>{seg.value}</strong>
        }
        return <span key={i}>{seg.value}</span>
      })}
    </span>
  )
}
