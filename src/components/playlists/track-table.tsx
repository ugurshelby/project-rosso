import Link from 'next/link'
import { TrackThumb } from './track-thumb'
import { TrackRowMenu } from './track-row-menu'
import styles from './playlist-detail.module.css'

interface Track {
  id: string
  title: string
  artist_name: string | string[]
  isrc: string | null
  duration_ms: number | null
  album: string | null
  album_image_url?: string | null
  spotify_id?: string | null
}

interface TrackRow {
  position: number
  tracks: Track | null
}

interface TrackTableProps {
  rows: TrackRow[]
}

/** Birincil sanatçı — detay sayfası bununla açılır (RPC tracks.artists[1] kullanır). */
function primaryArtist(artist: string | string[]): string | null {
  if (Array.isArray(artist)) return artist[0] ?? null
  return artist || null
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
          const artist = primaryArtist(t.artist_name)

          return (
            <div
              key={`${row.position}-${t.id}`}
              className={styles.trackRow}
              role="listitem"
            >
              <div className={styles.trackThumbWrap}>
                <TrackThumb trackId={t.id} title={t.title} artist={artistLabel(t.artist_name)} />
              </div>

              <div className={styles.trackInfo}>
                {/* Şarkı ve sanatçı adları artık detay sayfalarına götürür.
                    Albüm adı LINK DEĞİL — tracks.album canlıda 0/11679 dolu,
                    albüm sayfası boş çıkardı. */}
                <Link href={`/track/${t.id}`} className={styles.trackTitleLink}>
                  {t.title}
                </Link>
                {artist ? (
                  <Link
                    href={`/artist/${encodeURIComponent(artist)}`}
                    className={styles.trackArtistLink}
                  >
                    {artistLabel(t.artist_name)}
                  </Link>
                ) : (
                  <span className={styles.trackArtist}>{artistLabel(t.artist_name)}</span>
                )}
              </div>

              <TrackRowMenu
                trackId={t.id}
                title={t.title}
                artist={artist}
                spotifyId={t.spotify_id ?? null}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
