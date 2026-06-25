import styles from '@/app/(dashboard)/recap/recap.module.css'

interface TopListProps {
  tracks: Array<{
    raw_track_name: string | null
    raw_artist_name: string | null
    play_count: number
    total_ms: number
  }>
}

function formatRank(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function TopList({ tracks }: TopListProps) {
  return (
    <section className={styles.section} aria-label="En cok dinlenen sarkilar">
      <p className={styles.sectionEyebrow}>En Çok Dinlenen</p>

      <ol className={styles.trackList}>
        {tracks.map((track, i) => (
          <li key={i} className={styles.trackRow}>
            <span
              className={styles.trackRank}
              aria-label={`Siralama ${formatRank(i)}`}
            >
              {formatRank(i)}
            </span>
            <div className={styles.trackInfo}>
              <span className={styles.trackName}>
                {track.raw_track_name ?? '---'}
              </span>
              <span className={styles.trackArtist}>
                {track.raw_artist_name ?? '---'}
              </span>
            </div>
            <span className={styles.trackDuration}>
              {track.play_count.toLocaleString('tr-TR')} kez
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
