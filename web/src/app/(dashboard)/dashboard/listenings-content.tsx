'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { StatBlock } from '@/components/recap/stat-block'
import { TopList } from '@/components/recap/top-list'
import { PeriodSelector, formatPeriodSubLabel } from '@/components/recap/period-selector'
import { useT } from '@/lib/i18n/provider'
import styles from './dashboard.module.css'

import { useState } from 'react'
import type { Period } from '@/lib/analytics/engine'

interface TrackItem {
  track_id?: string | null
  raw_track_name: string | null
  raw_artist_name: string | null
  play_count: number
  total_ms: number
  album_image_url?: string | null
  image_url?: string | null
}

interface ArtistItem {
  artist_name: string
  play_count: number
  total_ms: number
  image_url?: string | null
}

interface SummaryData {
  total_ms: number
  total_tracks: number
  total_artists: number
}

interface PeriodData {
  summary: SummaryData
  topTracks: TrackItem[]
  topArtists: ArtistItem[]
}

interface ListeningsContentProps {
  defaultPeriod: Period
  allowedPeriods: Period[]
  initialDataByPeriod: Record<Period, PeriodData>
}

export function ListeningsContent({ defaultPeriod, allowedPeriods, initialDataByPeriod }: ListeningsContentProps) {
  const [period, setPeriod] = useState<Period>(defaultPeriod)
  const reduced = useReducedMotion()
  const { t, locale } = useT()

  const currentData = initialDataByPeriod[period]
  if (!currentData) return null

  const { summary, topTracks, topArtists } = currentData
  const hasPeriodData = summary.total_ms > 0
  const periodSubLabel = formatPeriodSubLabel(period, t, locale)

  return (
    <>
      {/* Kartın tamamında ağır çekim akan yumuşak nehir ambiyansı */}
      <div className={styles.listeningRiverCanvas} aria-hidden="true">
        <span className={styles.listeningRiverA} />
        <span className={styles.listeningRiverB} />
      </div>

      <div className={styles.listeningSectionHeader}>
        <div className={styles.listeningHeadingCol}>
          <h2 className={styles.sectionLabel}>{t('dashboard.listenings.title')}</h2>
          {periodSubLabel && (
            <motion.p
              key={periodSubLabel}
              className={styles.listeningPeriodMeta}
              aria-live="polite"
              title={periodSubLabel}
              initial={reduced ? false : { opacity: 0, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              {periodSubLabel}
            </motion.p>
          )}
        </div>
        <div className={styles.listeningControlCol}>
          <PeriodSelector
            value={period}
            periods={allowedPeriods}
            hideSubLabel
            onChange={(p) => {
              setPeriod(p)
              window.history.replaceState(null, '', `/dashboard?period=${p}`)
            }}
          />
        </div>
      </div>

      {/* StatBlock ve TopList yeniden mount edilmez: sayılar yumuşak interpolasyonla
          akar, Track/Artist sekmesi korunur ve sayfa 0px scroll sıçraması yaşar. */}
      <div className={styles.listeningBodyStage}>
        <StatBlock
          totalMs={summary.total_ms}
          totalTracks={summary.total_tracks}
          totalArtists={summary.total_artists}
        />

        {hasPeriodData ? (
          <TopList tracks={topTracks} artists={topArtists} periodKey={period} />
        ) : (
          <div className={styles.emptyState}>
            <p className={styles.emptyStateText}>
              {t('dashboard.listenings.noData')}{' '}
              <Link href="/data" prefetch={false} className={styles.emptyStateLink}>{t('dashboard.listenings.uploadData')}</Link>
            </p>
          </div>
        )}
      </div>
    </>
  )
}
