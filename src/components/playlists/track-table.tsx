import styles from './playlists.module.css'

interface Track {
  id: string
  title: string
  artist_name: string | string[]
  isrc: string | null
  duration_ms: number | null
  album: string | null
}

interface TrackRow {
  position: number
  tracks: Track | null
}

interface TrackTableProps {
  rows: TrackRow[]
}

function formatDuration(ms: number): string {
  const totalSecs = Math.floor(ms / 1000)
  const mins = Math.floor(totalSecs / 60)
  const secs = totalSecs % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function artistLabel(artist: string | string[]): string {
  if (Array.isArray(artist)) return artist.join(', ')
  return artist
}

export function TrackTable({ rows }: TrackTableProps) {
  if (rows.length === 0) {
    return (
      <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)' }}>
        Bu playlist&apos;te henüz şarkı yok.
      </p>
    )
  }

  return (
    <div className={styles.trackTable} role="list" aria-label="Playlist şarkıları">
      {rows.map((row) => {
        if (!row.tracks) return null
        const t = row.tracks
        return (
          <div key={`${row.position}-${t.id}`} className={styles.trackRow} role="listitem">
            <span className={styles.trackNum}>{row.position}</span>
            <div className={styles.trackInfo}>
              <span className={styles.trackTitle}>{t.title}</span>
              <span className={styles.trackArtist}>{artistLabel(t.artist_name)}</span>
            </div>
            {t.duration_ms != null && (
              <span className={styles.trackDuration}>{formatDuration(t.duration_ms)}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}
