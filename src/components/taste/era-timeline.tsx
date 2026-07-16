'use client'

import Link from 'next/link'
import type { EraShift } from '@/lib/analytics/identity'
import styles from './era-timeline.module.css'

const GENRE_COLORS: Record<string, string> = {
  'Jazz': '#D1B28F', 'Blues': '#CC3333', 'Metal': '#9EB3C7',
  'Folk': '#C8956C', 'Alternative': '#888888', 'Classical': '#8B0000',
  'Pop': '#FF69B4', 'Latin': '#E8883A', 'Hip-Hop': '#8888BB',
  'Electronic': '#00AADD', 'R&B': '#CC6688', 'Arabesque': '#FFAA00',
  'Country': '#FFBF00', 'Rock': '#CC2222', 'Indie': '#7788AA',
  'Soul': '#FF8C44', 'Türkçe Pop': '#AA33DD', 'Turkish Music': '#CC8800',
}

function getGenreColor(genre: string | null): string {
  if (!genre) return 'var(--color-accent)'
  const key = Object.keys(GENRE_COLORS).find(
    (k) => genre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(genre.toLowerCase())
  )
  return key ? GENRE_COLORS[key]! : 'var(--color-accent)'
}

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
        <p className={styles.empty}>
          Dinleme geçmişini yüklediğinde dinleme dönemlerin burada görünecek.
        </p>
      )}
    </section>
  )
}
