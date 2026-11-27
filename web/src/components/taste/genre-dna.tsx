'use client'

import type { GenreDistribution } from '@/lib/analytics/identity'
import { LockedPreview } from '@/components/ui/locked-preview'
import { useT } from '@/lib/i18n/provider'
import { formatNumber } from '@/lib/i18n'
import styles from './genre-dna.module.css'

interface GenreDNAProps {
  data: GenreDistribution
  coveragePct?: number
  isMature?: boolean
}

const PREVIEW_GENRES: GenreDistribution['genres'] = [
  { genre: 'pop', percentage: 34.2, track_count: 512 },
  { genre: 'hip-hop', percentage: 22.8, track_count: 341 },
  { genre: 'alternative', percentage: 16.5, track_count: 247 },
  { genre: 'rock', percentage: 12.1, track_count: 181 },
  { genre: 'electronic', percentage: 9.4, track_count: 141 },
  { genre: 'r&b', percentage: 5.0, track_count: 75 },
]

/** Monokrom Deep Violet yoğunluk tonları — renk karmaşası olmadan orantılı hiyerarşi. */
const TONAL_LEVELS = [
  'var(--accent-hover)',
  'var(--accent)',
  'var(--v1)',
  'var(--v2)',
  'var(--v3)',
  'var(--v4)',
] as const

function toneFor(index: number): string {
  return TONAL_LEVELS[Math.min(index, TONAL_LEVELS.length - 1)] ?? 'var(--v4)'
}

function formatRank(index: number): string {
  const rank = index + 1
  return rank < 10 ? `0${rank}` : `${rank}`
}

export function GenreDNA({ data, coveragePct, isMature }: GenreDNAProps) {
  const { t, locale } = useT()

  const items = !data.available || data.genres.length === 0 ? PREVIEW_GENRES : data.genres
  const isLocked = !data.available || data.genres.length === 0
  const maxPct = Math.max(...items.map((g) => g.percentage), 1)
  const totalPct = items.reduce((sum, g) => sum + g.percentage, 0) || 100
  const isGrowing = !isLocked && isMature === false && (coveragePct ?? 100) < 90

  const body = (
    <div className={styles.stage}>
      {/* Orantılı Soundscape DNA Şeridi */}
      <div className={styles.ribbonWrap} aria-hidden="true">
        <div className={styles.ribbon}>
          {items.map(({ genre, percentage }, index) => (
            <span
              key={genre}
              className={styles.ribbonSeg}
              style={{
                flexGrow: Math.max(percentage, 2),
                background: toneFor(index),
              }}
              title={`${genre} — ${percentage.toFixed(1)}%`}
            />
          ))}
        </div>
      </div>

      {/* Statik, özgür, ağırlığa göre boyutlanan bento akışı */}
      <div className={styles.grid} role="list">
        {items.map(({ genre, percentage, track_count }, index) => {
          const relativeFill = Math.max(10, Math.round((percentage / maxPct) * 100))
          const isLead = index === 0
          const isSecondary = index === 1 || index === 2
          const share = Math.round((percentage / totalPct) * 1000) / 10

          return (
            <div
              key={genre}
              role="listitem"
              className={[
                styles.tile,
                isLead ? styles.tileLead : isSecondary ? styles.tileSecondary : styles.tileCompact,
              ].join(' ')}
              style={{ '--tone': toneFor(index) } as React.CSSProperties}
            >
              <div className={styles.tileHeader}>
                <span className={styles.rank}>#{formatRank(index)}</span>
                <span className={styles.plays}>
                  {formatNumber(track_count, locale)}
                </span>
              </div>

              <div className={styles.tileMain}>
                <span className={styles.genreName}>{genre}</span>
                <span className={styles.genrePercent}>
                  {percentage.toFixed(1)}
                  <span className={styles.percentSign}>%</span>
                </span>
              </div>

              <div className={styles.meterTrack} aria-hidden="true">
                <div
                  className={styles.meterFill}
                  style={{ width: `${relativeFill}%` }}
                />
              </div>

              {isLead && (
                <div className={styles.leadMeta}>
                  <span className={styles.leadChip}>{t('taste.genreDna.shareOfTotal')}</span>
                  <span className={styles.leadShare}>%{share.toFixed(1)}</span>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )

  return (
    <section className={styles.section} aria-label={t('taste.genreDna.ariaLabel')}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{t('taste.genreDna.eyebrow')}</span>
        {!isLocked && (
          <p className={isGrowing ? styles.hintTight : styles.hint}>
            {t('taste.genreDna.hint', { count: data.genres.length })}
          </p>
        )}
        {isGrowing && (
          <p className={styles.growing} role="status">
            {t('taste.genreDna.growing', { pct: Math.round(coveragePct ?? 0) })}
          </p>
        )}
      </header>

      {isLocked ? (
        <LockedPreview label={t('taste.genreDna.locked')}>
          {body}
        </LockedPreview>
      ) : (
        body
      )}
    </section>
  )
}
