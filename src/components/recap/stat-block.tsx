import styles from '@/app/(dashboard)/recap/recap.module.css'

interface StatBlockProps {
  totalMs: number
  totalTracks: number
  totalArtists: number
  totalPlaylists: number
}

function formatMs(ms: number): string {
  const totalMinutes = Math.floor(ms / 60000)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours === 0) {
    return `${minutes}dak`
  }
  return `${hours}saat ${minutes}dak`
}

export function StatBlock({
  totalMs,
  totalTracks,
  totalArtists,
  totalPlaylists,
}: StatBlockProps) {
  const timeLabel = formatMs(totalMs)

  return (
    <section className={styles.heroBlock} aria-label="Toplam dinleme suresi">
      <p
        className={styles.heroDisplay}
        aria-label={`Toplam dinleme suresi: ${timeLabel}`}
      >
        {timeLabel}
      </p>
      <p className={styles.heroLabel}>Toplam Dinleme Suresi</p>

      <div className={styles.heroSecondaryRow} role="list">
        <div className={styles.heroSecondaryStat} role="listitem">
          <span className={styles.heroSecondaryValue}>{totalTracks.toLocaleString('tr-TR')}</span>
          <span className={styles.heroSecondaryLabel}>Şarkı</span>
        </div>
        <div className={styles.heroSecondaryStat} role="listitem">
          <span className={styles.heroSecondaryValue}>{totalArtists.toLocaleString('tr-TR')}</span>
          <span className={styles.heroSecondaryLabel}>Sanatçı</span>
        </div>
        <div className={styles.heroSecondaryStat} role="listitem">
          <span className={styles.heroSecondaryValue}>{totalPlaylists.toLocaleString('tr-TR')}</span>
          <span className={styles.heroSecondaryLabel}>Playlist</span>
        </div>
      </div>
    </section>
  )
}
