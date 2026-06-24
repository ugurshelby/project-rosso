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
            <p className={styles.artistName}>{topArtist.label}</p>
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
            <p className={styles.songName}>{topSong.label}</p>
            {topSong.sublabel && <p className={styles.songSub}>{topSong.sublabel}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
