import Link from 'next/link'
import type { Favorite } from '@/lib/profile/queries'
import styles from './TopArtistCard.module.css'

interface TopArtistCardProps {
  topArtist: Favorite | null
  topSong: Favorite | null
}

export function TopArtistCard({ topArtist, topSong }: TopArtistCardProps) {
  return (
    <div className={styles.card}>
      <span className={styles.label}>En Çok Dinlenen</span>

      {topArtist ? (
        <div className={styles.artistBlock}>
          {/* Avatar placeholder */}
          <div className={styles.artistAvatar} aria-hidden>
            <span className={styles.artistInitial}>
              {topArtist.label[0]?.toUpperCase() ?? '?'}
            </span>
            <span className={styles.avatarGlow} aria-hidden />
          </div>
          <div className={styles.artistMeta}>
            <p className={styles.artistName}>
              <Link href={`/artist/${encodeURIComponent(topArtist.label)}`} className="entity-link">
                {topArtist.label}
              </Link>
            </p>
            <p className={styles.artistSub}>{topArtist.sublabel ?? 'Sanatçı'}</p>
          </div>
        </div>
      ) : (
        <p className={styles.empty}>Henüz veri yok</p>
      )}

      {topSong && (
        <div className={styles.songRow}>
          <span className={styles.songIcon} aria-hidden>♪</span>
          <div className={styles.songMeta}>
            <p className={styles.songName}>
              {topSong.trackId ? (
                <Link href={`/track/${topSong.trackId}`} className="entity-link">
                  {topSong.label}
                </Link>
              ) : (
                topSong.label
              )}
            </p>
            {topSong.sublabel && (
              <p className={styles.songSub}>
                <Link
                  href={`/artist/${encodeURIComponent(topSong.sublabel)}`}
                  className="entity-link"
                >
                  {topSong.sublabel}
                </Link>
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
