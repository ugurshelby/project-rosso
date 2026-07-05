'use client'

import Link from 'next/link'
import { AlertTriangle } from 'lucide-react'
import { PlaylistCoverFallback } from './playlist-cover-fallback'
import { CoverArt } from '@/components/media/cover-art'
import { motion, useReducedMotion } from 'motion/react'
import { platformConfig } from '@/lib/platforms'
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

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function PlatformMicroLogo({ platform }: { platform: string }) {
  const config = platformConfig[platform as Platform]
  if (!config) return null
  return (
    <span
      className={styles.platformMicro}
      style={{ background: config.color }}
      title={config.label}
      aria-label={config.label}
    />
  )
}

interface PlaylistCardProps {
  playlist: PlaylistCardData
  hasMismatch?: boolean
  /** Yoğun grid modu — daha kompakt kart */
  compact?: boolean
}

export function PlaylistCard({ playlist, hasMismatch, compact }: PlaylistCardProps) {
  const reducedMotion = useReducedMotion()

  return (
    <motion.div
      whileHover={reducedMotion ? undefined : { y: -3, boxShadow: '0 10px 28px rgba(0,0,0,0.22)' }}
      transition={{ type: 'spring', stiffness: 380, damping: 24 }}
      style={{ position: 'relative' }}
    >
      {/* Mismatch uyarısı */}
      {hasMismatch && (
        <div className={styles.mismatchBadge} title="Bu platform bağlı değil — sync etkinleştirmek için Veri sayfasına git" role="img" aria-label="Platform bağlantısı eksik">
          <AlertTriangle size={11} />
        </div>
      )}

      <Link
        href={`/playlists/${playlist.id}`}
        className={`${styles.card} ${compact ? styles.cardCompact : ''}`}
        aria-label={playlist.name}
      >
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
            <CoverArt
              kind="playlist"
              id={playlist.id}
              size={compact ? 150 : 180}
              alt=""
              className={styles.coverArtFill}
              fallback={<PlaylistCoverFallback platform={playlist.platform} iconSize={20} />}
            />
          )}
          {/* Platform micro logo — sağ alt köşe */}
          <div className={styles.coverPlatformLogo}>
            <PlatformMicroLogo platform={playlist.platform} />
          </div>
        </motion.div>
        <div className={styles.cardBody}>
          <p className={styles.cardName}>{playlist.name}</p>
          <div className={styles.cardMeta}>
            {playlist.track_count != null && (
              <span className={styles.cardTrackCount}>{playlist.track_count} şarkı</span>
            )}
            {!compact && playlist.synced_at && (
              <span className={styles.cardSyncedAt}>Son güncelleme: {formatLastSync(playlist.synced_at)}</span>
            )}
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
