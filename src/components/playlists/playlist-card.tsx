'use client'

import Link from 'next/link'
import { Music } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { PlatformBadge } from '@/components/ui/badge'
import type { Platform } from '@/types/database'
import styles from './playlists.module.css'

export interface PlaylistCardData {
  id: string
  name: string
  platform: string
  track_count: number | null
  cover_url: string | null
  synced_at: string | null
}

export function PlaylistCard({ playlist }: { playlist: PlaylistCardData }) {
  const reducedMotion = useReducedMotion()

  return (
    <motion.div
      whileHover={reducedMotion ? undefined : { y: -3, boxShadow: '0 10px 28px rgba(0,0,0,0.22)' }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
    >
      <Link href={`/playlists/${playlist.id}`} className={styles.card} aria-label={playlist.name}>
        <motion.div
          className={styles.cover}
          whileHover={reducedMotion ? undefined : { scale: 1.04 }}
          transition={{ type: 'spring', stiffness: 380, damping: 24 }}
          style={{ overflow: 'hidden' }}
        >
          {playlist.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={playlist.cover_url} alt="" className={styles.coverImg} />
          ) : (
            <div className={styles.coverFallback} aria-hidden>
              <Music size={20} />
            </div>
          )}
        </motion.div>
        <div className={styles.cardBody}>
          <p className={styles.cardName}>{playlist.name}</p>
          <div className={styles.cardMeta}>
            <PlatformBadge platform={playlist.platform as Platform} />
            {playlist.track_count != null && (
              <span className={styles.cardTrackCount}>{playlist.track_count} şarkı</span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
