'use client'

import { useState } from 'react'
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

export function EraTimeline({ data }: EraTimelineProps) {
  const [openYear, setOpenYear] = useState<number | null>(null)

  const openEntry = data.available ? data.years.find((y) => y.year === openYear) : null
  const openColor = openEntry ? getGenreColor(openEntry.top_genre) : 'var(--color-accent)'

  const eraGenreStops = data.available && data.years.length > 0
    ? data.years.map((y) => getGenreColor(y.top_genre))
    : []
  const eraGradient = eraGenreStops.length > 1
    ? `linear-gradient(to right, ${eraGenreStops.join(', ')})`
    : `linear-gradient(to right, var(--color-accent), var(--color-accent-hover))`

  return (
    <section className={styles.section} aria-label="Dönemsel evrim">
      <span className={styles.eyebrow}>Dönemsel Evrim</span>

      {data.available && data.years.length > 0 && (
        <div className={styles.gradientBand} aria-hidden="true">
          <div className={styles.gradientFill} style={{ background: eraGradient }} />
        </div>
      )}

      <div className={styles.timeline}>
        <div className={styles.lineTrack} aria-hidden="true" />
        <div className={styles.years} role="list">
          {data.available && data.years.length > 0
            ? data.years.map(({ year, top_artist, top_genre }) => {
                const color = getGenreColor(top_genre)
                const isOpen = openYear === year
                return (
                  <div key={year} className={styles.yearItem} role="listitem">
                    <button
                      className={[styles.pill, isOpen ? styles.pillActive : ''].filter(Boolean).join(' ')}
                      style={{ '--era-color': color } as React.CSSProperties}
                      onClick={() => setOpenYear((p) => (p === year ? null : year))}
                      aria-expanded={isOpen}
                      aria-label={`${year}: ${top_artist}${top_genre ? ` · ${top_genre}` : ''}`}
                    >
                      <div className={[styles.dot, isOpen ? styles.dotActive : ''].filter(Boolean).join(' ')} aria-hidden="true" />
                      <span className={[styles.yearLabel, isOpen ? styles.yearLabelActive : ''].filter(Boolean).join(' ')}>
                        {year}
                      </span>
                      <span className={styles.artistLabel} title={top_artist}>
                        {top_artist.length > 8 ? `${top_artist.slice(0, 7)}…` : top_artist}
                      </span>
                    </button>
                  </div>
                )
              })
            : ['2020','2021','2022','2023','2024','2025'].map((y) => (
                <div key={y} className={styles.yearItem} role="listitem">
                  <div className={styles.pill}>
                    <div className={styles.dot} aria-hidden="true" />
                    <span className={styles.yearLabel}>{y}</span>
                  </div>
                </div>
              ))}
        </div>
      </div>

      {openEntry && (
        <div
          className={styles.detailCard}
          style={{ '--era-color': openColor } as React.CSSProperties}
          aria-live="polite"
        >
          <span className={styles.detailYear}>{openEntry.year}</span>
          <p className={styles.detailArtist}>{openEntry.top_artist}</p>
          {openEntry.top_genre && (
            <span className={styles.detailGenre}>{openEntry.top_genre}</span>
          )}
        </div>
      )}

      {!data.available && (
        <p className={styles.empty}>Export yüklediğinde dinleme dönemlerin burada görünecek.</p>
      )}
    </section>
  )
}
