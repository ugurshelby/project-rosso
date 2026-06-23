import { Users } from 'lucide-react'
import type { Favorite, ProfileFavorites } from '@/lib/profile/queries'
import styles from './PinnedPlaylist.module.css'

interface TopTrackRow {
  rank: number
  trackName: string
  artistName: string | null
  playCount?: number
}

interface PinnedPlaylistProps {
  favorites: ProfileFavorites
  topTracks: TopTrackRow[]
}

const COVER_GRADIENTS = [
  'linear-gradient(135deg, #7C3AED 0%, #4F46E5 50%, #0EA5E9 100%)',
  'linear-gradient(135deg, #F59E0B 0%, #EF4444 100%)',
  'linear-gradient(135deg, #10B981 0%, #3B82F6 100%)',
]

export function PinnedPlaylist({ favorites, topTracks }: PinnedPlaylistProps) {
  const topSong = favorites.topSong
  const topArtist = favorites.topArtist

  return (
    <div className={styles.card}>
      {/* Card header */}
      <div className={styles.cardHeader}>
        <span className={styles.sectionLabel}>Sabitlenmiş Liste</span>
        <button type="button" className={styles.fansLink} disabled title="Yakında">
          <Users size={12} aria-hidden />
          Hayranlar da seviyor
        </button>
      </div>

      {/* Cover + info */}
      <div className={styles.playlistMeta}>
        <div
          className={styles.cover}
          style={{ background: COVER_GRADIENTS[0] }}
          aria-hidden
        />
        <div className={styles.playlistInfo}>
          <h2 className={styles.playlistName}>
            {topArtist?.label ? `${topArtist.label} Koleksiyonu` : 'Müzik Arşivim'}
          </h2>
          <p className={styles.playlistDesc}>
            {topSong
              ? `"${topSong.label}" başta olmak üzere en çok dinlediklerinden oluşan kişisel arşiv.`
              : 'Dinleme geçmişinden derlenen kişisel koleksiyon.'}
          </p>
          <div className={styles.playlistStats}>
            <span>{topTracks.length} şarkı</span>
            <span className={styles.dot} aria-hidden>·</span>
            <span>Tüm zamanlar</span>
          </div>
        </div>
      </div>

      {/* Track list */}
      <div className={styles.trackList}>
        {topTracks.slice(0, 3).map((t, i) => (
          <div key={t.rank} className={styles.trackRow}>
            <span className={styles.trackRank}>{i + 1}</span>
            <div
              className={styles.trackThumb}
              style={{ background: COVER_GRADIENTS[i % COVER_GRADIENTS.length] }}
              aria-hidden
            />
            <div className={styles.trackMeta}>
              <span className={styles.trackName}>{t.trackName}</span>
              <span className={styles.trackArtist}>{t.artistName ?? '—'}</span>
            </div>
            {t.playCount != null && (
              <span className={styles.trackDuration}>
                {t.playCount.toLocaleString('tr-TR')} çalma
              </span>
            )}
          </div>
        ))}
        {topTracks.length === 0 && (
          <p className={styles.empty}>Henüz yeterli veri yok.</p>
        )}
      </div>
    </div>
  )
}
