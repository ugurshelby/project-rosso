'use client'

import Link from 'next/link'
import type { EraShift } from '@/lib/analytics/identity'
import { getGenreColor as getGenreColorBase } from '@/lib/genre-colors'
import { LockedPreview } from '@/components/ui/locked-preview'
import styles from './era-timeline.module.css'

function getGenreColor(genre: string | null): string {
  if (!genre) return 'var(--color-accent)'
  return getGenreColorBase(genre)
}

// Boş durum önizlemesi (kilitli/blur sistemi, Efendim madde 9) — temsili yıllar.
const PREVIEW_YEARS: EraShift['years'] = [
  { year: 2023, top_artist: 'Sanatçı A', top_genre: 'pop' },
  { year: 2024, top_artist: 'Sanatçı B', top_genre: 'alternatif' },
  { year: 2025, top_artist: 'Sanatçı C', top_genre: 'hip-hop' },
]

interface EraTimelineProps {
  data: EraShift
}

/**
 * Kronolojik zaman şeridi — her yılın top sanatçısı, soldan sağa artan yıl.
 * Sonsuz kayan karusel değil: sabit, okunabilir bir tarih ekseni. Yatay taşma
 * yalnızca bu bileşenin kendi içinde (overflow-x), sayfa gövdesi taşmaz.
 */
function ArtistTimeline({ years }: { years: EraShift['years'] }) {
  if (years.length === 0) return null

  // Kronolojik sıra garanti (getEraShift zaten sıralı döner, yine de sabitle).
  const ordered = [...years].sort((a, b) => a.year - b.year)

  return (
    <div
      className={styles.timelineViewport}
      role="region"
      aria-label="Yıllara göre en iyi sanatçılar"
    >
      <ol className={styles.timelineTrack}>
        {ordered.map(({ year, top_artist, top_genre }, i) => {
          const color = getGenreColor(top_genre)
          return (
            <li
              key={year}
              className={styles.artistCard}
              style={{ '--card-color': color } as React.CSSProperties}
              aria-label={`${year}: ${top_artist}${top_genre ? ` · ${top_genre}` : ''}`}
            >
              <div className={styles.artistCardGlow} aria-hidden />
              <div className={styles.artistCardInner}>
                <span className={styles.artistYear}>{year}</span>
                <p className={styles.artistName}>
                  <Link href={`/artist/${encodeURIComponent(top_artist)}`} className="entity-link">
                    {top_artist}
                  </Link>
                </p>
                {top_genre && (
                  <span className={styles.artistGenre}>{top_genre}</span>
                )}
              </div>
              {i < ordered.length - 1 && (
                <span className={styles.timelineConnector} aria-hidden />
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

function GenreEvolution({ years }: { years: EraShift['years'] }) {
  const transitions: { genre: string; color: string }[] = []
  for (const { top_genre } of years) {
    if (!top_genre) continue
    const last = transitions[transitions.length - 1]
    if (!last || last.genre !== top_genre) {
      transitions.push({ genre: top_genre, color: getGenreColor(top_genre) })
    }
  }

  if (transitions.length < 2) return null

  return (
    <div className={styles.genreGrid} aria-label="Favori tür değişimi">
      {transitions.map(({ genre, color }, i) => (
        <div key={`${genre}-${i}`} className={styles.genreItem}>
          <div
            className={styles.genreCard}
            style={{ '--genre-color': color } as React.CSSProperties}
          >
            <div className={styles.genreCardBorder} aria-hidden />
            <span className={styles.genreLabel}>{genre}</span>
          </div>
          {i < transitions.length - 1 && (
            <div className={styles.genreArrow} aria-hidden>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function EraTimeline({ data }: EraTimelineProps) {
  return (
    <section className={styles.section} aria-label="Dönemsel evrim">
      <span className={styles.eyebrow}>Dönemsel Evrim</span>

      {data.available && data.years.length > 0 ? (
        <>
          <ArtistTimeline years={data.years} />
          <GenreEvolution years={data.years} />
        </>
      ) : (
        <LockedPreview label="Dinleme geçmişini yüklediğinde dinleme dönemlerin burada görünecek.">
          <ArtistTimeline years={PREVIEW_YEARS} />
          <GenreEvolution years={PREVIEW_YEARS} />
        </LockedPreview>
      )}
    </section>
  )
}
