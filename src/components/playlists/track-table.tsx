import { MoreHorizontal } from 'lucide-react'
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
      <div className={styles.trackTableBody} role="list" aria-label="Playlist şarkıları">
        {rows.map((row) => {
          if (!row.tracks) return null
          const t = row.tracks
          const menuDetails: { label: string; value: string }[] = []
          if (t.album) menuDetails.push({ label: 'Albüm', value: t.album })
          if (t.duration_ms != null) {
            menuDetails.push({
              label: 'Süre',
              value: formatDuration(t.duration_ms),
            })
          }
          if (t.isrc) menuDetails.push({ label: 'ISRC', value: t.isrc })

          return (
            <div
              key={`${row.position}-${t.id}`}
              className={styles.trackRow}
              role="listitem"
            >
              <div className={styles.trackThumbWrap}>
                <TrackThumb trackId={t.id} />
              </div>

              <div className={styles.trackInfo}>
                <span className={styles.trackTitle}>{t.title}</span>
                <span className={styles.trackArtist}>
                  {artistLabel(t.artist_name)}
                </span>
              </div>

              <details className={styles.trackRowMenu}>
                <summary
                  className={styles.trackRowMenuTrigger}
                  aria-label={`${t.title} — daha fazla bilgi`}
                >
                  <MoreHorizontal size={18} strokeWidth={1.75} aria-hidden />
                </summary>
                <div className={styles.trackRowMenuPanel} role="menu">
                  {menuDetails.length > 0 ? (
                    menuDetails.map((item) => (
                      <p key={item.label} className={styles.trackRowMenuItem}>
                        <span className={styles.trackRowMenuLabel}>
                          {item.label}
                        </span>
                        {item.value}
                      </p>
                    ))
                  ) : (
                    <p className={styles.trackRowMenuItem}>
                      <span className={styles.trackRowMenuLabel}>
                        Bu parça için ek bilgi yok
                      </span>
                    </p>
                  )}
                </div>
              </details>
            </div>
          )
        })}
      </div>
    </div>
  )
}
