'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Music } from 'lucide-react'
import type { LastPlayedTrack, ProfileData } from '@/lib/profile/queries'
import { CoverArt } from '@/components/media/cover-art'
import styles from './LastPlayedWidget.module.css'

export interface LastPlayedWidgetProps {
  /** Explicit target userId. If provided and track/profileData not provided, fetches public stats. */
  userId?: string
  /** Explicit track data. If provided, skips remote fetching. */
  track?: LastPlayedTrack | null
  /** Full profile data if already loaded by parent. */
  profileData?: ProfileData | null
  /** Whether to show header label ('Last played' + Live/Archive badge) */
  showTitle?: boolean
  className?: string
}

function formatRelativeTime(isoString: string): string {
  try {
    const diff = Date.now() - new Date(isoString).getTime()
    const mins = Math.floor(diff / 60_000)
    const hours = Math.floor(diff / 3_600_000)
    const days = Math.floor(diff / 86_400_000)
    if (mins < 1) return 'Just now'
    if (mins < 60) return `${mins}m ago`
    if (hours < 24) return `${hours}h ago`
    return `${days}d ago`
  } catch {
    return 'Recently'
  }
}

/**
 * Universal LastPlayedWidget component.
 * Decoupled from active session — accepts explicit userId, track, or profileData.
 * Follows Apple Design guidelines: subtle materials, smooth hover states, clean fallbacks.
 */
export function LastPlayedWidget({
  userId,
  track: propTrack,
  profileData,
  showTitle = true,
  className,
}: LastPlayedWidgetProps) {
  const initialTrack = propTrack !== undefined ? propTrack : profileData?.lastPlayed ?? null
  const [track, setTrack] = useState<LastPlayedTrack | null>(initialTrack)
  const [loading, setLoading] = useState<boolean>(!initialTrack && Boolean(userId))

  useEffect(() => {
    if (propTrack !== undefined) {
      setTrack(propTrack)
      setLoading(false)
      return
    }
    if (profileData?.lastPlayed !== undefined) {
      setTrack(profileData.lastPlayed)
      setLoading(false)
      return
    }

    if (!userId) {
      setLoading(false)
      return
    }

    let active = true
    setLoading(true)

    fetch(`/api/profile/${encodeURIComponent(userId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProfileData | null) => {
        if (active) {
          setTrack(data?.lastPlayed ?? null)
          setLoading(false)
        }
      })
      .catch(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [userId, propTrack, profileData])

  return (
    <div className={`${styles.widget} ${className ?? ''}`}>
      {showTitle && (
        <div className={styles.header}>
          <span className={styles.label}>Last played</span>
          <span className={styles.badge}>
            <span className={styles.dot} aria-hidden />
            Archive
          </span>
        </div>
      )}

      {loading ? (
        <div className={styles.skeletonCard} aria-busy="true" aria-label="Loading last played track">
          <div className={styles.skeletonArt} />
          <div className={styles.skeletonInfo}>
            <div className={styles.skeletonLine} style={{ width: '60%' }} />
            <div className={styles.skeletonLine} style={{ width: '40%' }} />
          </div>
        </div>
      ) : track ? (
        <div className={styles.player}>
          {track.trackId ? (
            <CoverArt
              kind="track"
              id={track.trackId}
              size={52}
              alt=""
              className={styles.albumArt}
              fallback={<Music size={20} strokeWidth={1.5} />}
            />
          ) : (
            <div className={styles.albumArt} aria-hidden>
              <div className={styles.albumGradient}>
                <Music size={20} className={styles.musicIcon} aria-hidden />
              </div>
            </div>
          )}
          <div className={styles.trackInfo}>
            <p className={styles.trackName}>
              {track.trackId ? (
                <Link href={`/track/${track.trackId}`} prefetch={false} className="entity-link">
                  {track.trackName}
                </Link>
              ) : (
                track.trackName
              )}
            </p>
            <p className={styles.artistName}>
              {track.artistName ? (
                <Link
                  href={`/artist/${encodeURIComponent(track.artistName)}`}
                  prefetch={false}
                  className="entity-link"
                >
                  {track.artistName}
                </Link>
              ) : (
                'Unknown artist'
              )}
            </p>
            <p className={styles.playedAt}>{formatRelativeTime(track.playedAt)}</p>
          </div>
        </div>
      ) : (
        <div className={styles.empty}>
          <Music size={20} aria-hidden className={styles.emptyIcon} />
          <p>Nothing played recently.</p>
        </div>
      )}

      {track && !loading && (
        <div className={styles.progressWrap} aria-hidden>
          <div className={styles.progressBar} />
        </div>
      )}
    </div>
  )
}
