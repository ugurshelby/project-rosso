import { TrackThumb } from './track-thumb'
import styles from './playlist-detail.module.css'

interface Track {
  id: string
  title: string
  artist_name: string | string[]
  isrc: string | null
  duration_ms: number | null
  album: string | null
  album_image_url?: string | null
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
      <p className={styles.trackEmpty}>
        Bu playlist&apos;te henüz şarkı yok.
      </p>
    )
  }

  return (
    <div className={styles.trackTableWrap}>
      <div className={styles.trackTableHeader} role="row" aria-hidden>
        <span aria-hidden />
        <span className={styles.trackHeaderNum}>#</span>
        <span>Başlık</span>
        <span className={styles.trackHeaderAlbum}>Albüm</span>
        <span className={styles.trackHeaderDuration}>Süre</span>
      </div>

      <div className={styles.trackTableBody} role="list" aria-label="Playlist şarkıları">
        {rows.map((row) => {
          if (!row.tracks) return null
          const t = row.tracks
          return (
            <div
              key={`${row.position}-${t.id}`}
              className={styles.trackRow}
              role="listitem"
            >
              <TrackThumb albumImageUrl={t.album_image_url} />
              <span className={styles.trackNum}>{row.position}</span>
              <div className={styles.trackInfo}>
                <span className={styles.trackTitle}>{t.title}</span>
                <span className={styles.trackArtist}>{artistLabel(t.artist_name)}</span>
              </div>
              <div className={styles.trackAlbumCol}>
                <span className={styles.trackAlbum}>{t.album ?? '—'}</span>
              </div>
              <span className={styles.trackDuration}>
                {t.duration_ms != null ? formatDuration(t.duration_ms) : '—'}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
