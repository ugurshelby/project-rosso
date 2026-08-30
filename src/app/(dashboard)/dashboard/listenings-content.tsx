'use client'

import Link from 'next/link'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { SPRING_UI } from '@/lib/motion/apple-spring'
import { StatBlock } from '@/components/recap/stat-block'
import { TopList } from '@/components/recap/top-list'
import styles from './dashboard.module.css'

interface TrackItem {
  track_id?: string | null
  raw_track_name: string | null
  raw_artist_name: string | null
  play_count: number
  total_ms: number
  album_image_url?: string | null
  /**
   * Paketten gelen kapak (plan 08). Bu ara katman veriyi yalnız TAŞIR; alan
   * burada tanımlı olmasaydı `TopList`'e ulaşsa bile sözleşme eksik kalırdı.
   */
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

interface ListeningsContentProps {
  period: string
  summary: SummaryData
  topTracks: TrackItem[]
  topArtists: ArtistItem[]
}

export function ListeningsContent({ period, summary, topTracks, topArtists }: ListeningsContentProps) {
  const reduced = useReducedMotion()
  const hasPeriodData = summary.total_ms > 0

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={period}
        initial={reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={reduced ? { opacity: 1, x: 0 } : { opacity: 0, x: -24 }}
        transition={SPRING_UI}
      >
        <StatBlock
          totalMs={summary.total_ms}
          totalTracks={summary.total_tracks}
          totalArtists={summary.total_artists}
        />

        {hasPeriodData ? (
          <TopList tracks={topTracks} artists={topArtists} />
        ) : (
          <div className={styles.emptyState}>
            <p className={styles.emptyStateText}>
              Bu dönem için henüz veri yok.{' '}
              <Link href="/data" className={styles.emptyStateLink}>Veri yükle</Link>
            </p>
          </div>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
