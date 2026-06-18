import styles from '@/app/(dashboard)/recap/recap.module.css'

interface TopListProps {
  tracks: Array<{
    raw_track_name: string | null
    raw_artist_name: string | null
    play_count: number
    total_ms: number
  }>
}

function formatMsToMinSec(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function formatRank(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function TopList({ tracks }: TopListProps) {
  return (
    <section className={styles.section} aria-label="En cok dinlenen sarkilar">
      <p className={styles.sectionEyebrow}>En Cok Dinlenen</p>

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
              {formatMsToMinSec(track.total_ms)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
