import Link from 'next/link'
import { Music } from 'lucide-react'
import type { LastPlayedTrack } from '@/lib/profile/queries'
import { CoverArt } from '@/components/media/cover-art'
import styles from './LastPlayedCard.module.css'

interface LastPlayedCardProps {
  track: LastPlayedTrack | null
}

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const mins = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)
  if (mins < 60) return `${mins} minutes ago`
  if (hours < 24) return `${hours} hours ago`
  return `${days} days ago`
}

export function LastPlayedCard({ track }: LastPlayedCardProps) {
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <span className={styles.label}>Last played</span>
        <span className={styles.badge}>
          <span className={styles.dot} aria-hidden />
          Archive
        </span>
      </div>

      {track ? (
        <div className={styles.player}>
          {track.trackId ? (
            <CoverArt
              kind="track"
              id={track.trackId}
              size={56}
              alt=""
              className={styles.albumArt}
              fallback={<Music size={20} strokeWidth={1.5} />}
            />
          ) : (
            <div className={styles.albumArt} aria-hidden>
              <div className={styles.albumGradient} />
              <Music size={20} className={styles.musicIcon} aria-hidden />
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
          <Music size={24} aria-hidden className={styles.emptyIcon} />
          <p>Nothing played yet.</p>
        </div>
      )}

      {/* Static progress bar for visual effect */}
      {track && (
        <div className={styles.progressWrap} aria-hidden>
          <div className={styles.progressBar} />
        </div>
      )}
    </div>
  )
}
