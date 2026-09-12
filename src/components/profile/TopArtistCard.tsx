import Link from 'next/link'
import { Music2 } from 'lucide-react'
import type { Favorite } from '@/lib/profile/queries'
import { CoverArt } from '@/components/media/cover-art'
import styles from './TopArtistCard.module.css'

interface TopArtistCardProps {
  topArtist: Favorite | null
  topSong: Favorite | null
}

function formatMinutes(minutes: number | undefined): string | null {
  if (!minutes || minutes <= 0) return null
  if (minutes < 60) return `${minutes} dk`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m > 0 ? `${h} sa ${m} dk` : `${h} sa`
}

export function TopArtistCard({ topArtist, topSong }: TopArtistCardProps) {
  return (
    <div className={styles.card}>
      <span className={styles.label}>Most played</span>

      {topArtist ? (
        <div className={styles.artistBlock}>
          {/* Gerçek sanatçı görseli (2026-07-17: baş harf placeholder yerine) */}
          <CoverArt
            kind="artist"
            id={topArtist.label}
            size={48}
            rounded
            alt=""
            className={styles.artistAvatar}
            fallback={<Music2 size={18} strokeWidth={1.5} aria-hidden />}
          />
          <div className={styles.artistMeta}>
            <p className={styles.artistName}>
              <Link href={`/artist/${encodeURIComponent(topArtist.label)}`} prefetch={false} className="entity-link">
                {topArtist.label}
              </Link>
            </p>
            <p className={styles.artistSub}>
              {topArtist.sublabel ?? 'Artist'}
              {formatMinutes(topArtist.minutesPlayed) && ` · ${formatMinutes(topArtist.minutesPlayed)}`}
            </p>
          </div>
        </div>
      ) : (
        <p className={styles.empty}>No data yet</p>
      )}

      {topSong && (
        <div className={styles.songRow}>
          {/* Gerçek track kapağı (2026-07-17: nota unicode yerine) */}
          <CoverArt
            kind="track"
            id={topSong.trackId ?? topSong.label}
            size={36}
            rounded
            alt=""
            className={styles.songArt}
            fallback={<Music2 size={14} strokeWidth={1.5} aria-hidden />}
          />
          <div className={styles.songMeta}>
            <p className={styles.songName}>
              {topSong.trackId ? (
                <Link href={`/track/${topSong.trackId}`} prefetch={false} className="entity-link">
                  {topSong.label}
                </Link>
              ) : (
                topSong.label
              )}
            </p>
            <p className={styles.songSub}>
              {topSong.sublabel && (
                <Link
                  href={`/artist/${encodeURIComponent(topSong.sublabel)}`}
                  prefetch={false}
                  className="entity-link"
                >
                  {topSong.sublabel}
                </Link>
              )}
              {formatMinutes(topSong.minutesPlayed) && ` · ${formatMinutes(topSong.minutesPlayed)}`}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
