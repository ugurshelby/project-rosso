'use client'

import { useState } from 'react'
import type { GenreDistribution } from '@/lib/analytics/identity'
import styles from './genre-dna.module.css'

const GENRE_COLORS: Record<string, string> = {
  'Jazz':         '#D1B28F',
  'Blues':        '#CC3333',
  'Metal':        '#9EB3C7',
  'Folk':         '#C8956C',
  'Alternative':  '#888888',
  'Classical':    '#8B0000',
  'Pop':          '#FF69B4',
  'Latin':        '#E8883A',
  'Hip-Hop':      '#8888BB',
  'Electronic':   '#00AADD',
  'R&B':          '#CC6688',
  'Arabesque':    '#FFAA00',
  'Country':      '#FFBF00',
  'Rock':         '#CC2222',
  'Indie':        '#7788AA',
  'Soul':         '#FF8C44',
  'Türkçe Pop':   '#AA33DD',
  'Turkish Music':'#CC8800',
}

function getGenreColor(genre: string): string {
  const key = Object.keys(GENRE_COLORS).find(
    (k) => genre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(genre.toLowerCase())
  )
  return key ? GENRE_COLORS[key]! : 'var(--color-accent)'
}

interface GenreDNAProps {
  data: GenreDistribution
}

export function GenreDNA({ data }: GenreDNAProps) {
  const [openGenre, setOpenGenre] = useState<string | null>(null)

  function toggle(genre: string) {
    setOpenGenre((prev) => (prev === genre ? null : genre))
  }

  if (!data.available || data.genres.length === 0) {
    return (
      <section className={styles.section} aria-label="Tür DNA'sı">
        <span className={styles.eyebrow}>Tür DNA&apos;sı</span>
        <p className={styles.empty}>Dinleme geçmişini yüklediğinde türlerin burada görünecek.</p>
      </section>
    )
  }

  return (
    <section className={styles.section} aria-label="Tür DNA'sı">
      <span className={styles.eyebrow}>Tür DNA&apos;sı</span>
      <div className={styles.grid} role="list">
        {data.genres.map(({ genre, percentage, track_count }) => {
          const color = getGenreColor(genre)
          const isOpen = openGenre === genre
          return (
            <div
              key={genre}
              className={[styles.tile, isOpen ? styles.tileActive : ''].filter(Boolean).join(' ')}
              style={{ '--genre-color': color } as React.CSSProperties}
              role="listitem"
              onClick={() => toggle(genre)}
              aria-expanded={isOpen}
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(genre) } }}
            >
              <div className={styles.tileContent}>
                <div className={styles.tileTop}>
                  <span className={styles.genreName}>{genre}</span>
                  <span className={styles.genrePercent}>{percentage.toFixed(1)}%</span>
                </div>
                <div
                  className={styles.progressBar}
                  style={{ width: `${Math.min(100, percentage * 2)}%` }}
                  aria-hidden="true"
                />
                <span className={styles.tapHint}>{isOpen ? 'kapat ↑' : 'detay ↓'}</span>
              </div>
              {isOpen && (
                <div className={styles.accordionPanel} aria-label={`${genre} detayı`}>
                  <div className={styles.accordionRow}>
                    <span className={styles.accordionKey}>Dinleme sayısı</span>
                    <span className={styles.accordionVal}>{track_count.toLocaleString('tr-TR')}</span>
                  </div>
                  <div className={styles.accordionRow}>
                    <span className={styles.accordionKey}>Toplam içinde payı</span>
                    <span className={styles.accordionVal}>%{percentage.toFixed(1)}</span>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </section>
  )
}
