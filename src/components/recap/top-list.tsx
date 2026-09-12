'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Disc3, Mic2 } from 'lucide-react'
import { motion } from 'motion/react'
import { CoverArt } from '@/components/media/cover-art'
import styles from '@/app/(dashboard)/recap/recap.module.css'

interface TrackItem {
  track_id?: string | null
  raw_track_name: string | null
  raw_artist_name: string | null
  play_count: number
  total_ms: number
  album_image_url?: string | null
  /**
   * Paketten gelen kapak (plan 08 / migration 0214). Doluysa `CoverArt src=`
   * yolu: observer kurulmaz, `/api/images/…` isteği ATILMAZ, kapak ilk
   * render'da basılır. `null` ise eski lazy yol çalışır.
   */
  image_url?: string | null
}

interface ArtistItem {
  artist_name: string
  play_count: number
  total_ms: number
  /** Sanatçı görseli — paketten (bkz. TrackItem.image_url). */
  image_url?: string | null
}

interface TopListProps {
  tracks: TrackItem[]
  artists?: ArtistItem[]
}

function formatRank(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function TopList({ tracks, artists }: TopListProps) {
  const [mode, setMode] = useState<'tracks' | 'artists'>('tracks')
  const showToggle = artists && artists.length > 0

  return (
    <section className={styles.section} aria-label="Most played">
      <div className={styles.sectionHeader}>
        <p className={styles.sectionEyebrow}>Most played</p>
        {showToggle && (
          <div
            className={styles.topListToggle}
            role="tablist"
            aria-label="Choose view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'tracks'}
              className={[
                styles.topListTab,
                mode === 'tracks' ? styles.topListTabActive : '',
              ].filter(Boolean).join(' ')}
              onClick={() => setMode('tracks')}
            >
              Track
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'artists'}
              className={[
                styles.topListTab,
                mode === 'artists' ? styles.topListTabActive : '',
              ].filter(Boolean).join(' ')}
              onClick={() => setMode('artists')}
            >
              Artist
            </button>
          </div>
        )}
      </div>

      {mode === 'tracks' ? (
        <motion.div
          key="tracks-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <ol className={styles.trackList}>
            {tracks.map((track, i) => (
              <li
                key={track.track_id ?? `${track.raw_track_name}-${i}`}
                className={styles.trackRow}
              >
                <span className={styles.trackRank} role="img" aria-label={`Rank ${formatRank(i)}`}>
                  {formatRank(i)}
                </span>
                {track.track_id ? (
                  <CoverArt
                    kind="track"
                    id={track.track_id}
                    size={40}
                    className={styles.trackCoverFrame}
                    alt={track.raw_track_name ?? 'Track cover'}
                    src={track.image_url ?? null}
                    fallbackTitle={track.raw_track_name ?? undefined}
                    fallbackSubtitle={track.raw_artist_name ?? undefined}
                    fallback={<Disc3 size={16} strokeWidth={1.5} />}
                  />
                ) : (
                  <div className={styles.trackCoverPlaceholder} aria-hidden="true" />
                )}
                <div className={styles.trackInfo}>
                  {track.track_id ? (
                    <Link href={`/track/${track.track_id}`} prefetch={false} className={`${styles.trackName} entity-link`}>
                      {track.raw_track_name ?? '---'}
                    </Link>
                  ) : (
                    <span className={styles.trackName}>{track.raw_track_name ?? '---'}</span>
                  )}
                  {track.raw_artist_name ? (
                    <Link
                      href={`/artist/${encodeURIComponent(track.raw_artist_name)}`}
                      prefetch={false}
                      className={`${styles.trackArtist} entity-link`}
                    >
                      {track.raw_artist_name}
                    </Link>
                  ) : (
                    <span className={styles.trackArtist}>---</span>
                  )}
                </div>
                <span className={styles.trackDuration}>
                  {track.play_count.toLocaleString('en-US')} {track.play_count === 1 ? 'play' : 'plays'}
                </span>
              </li>
            ))}
          </ol>
        </motion.div>
      ) : (
        <motion.div
          key="artists-view"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <ol className={styles.trackList}>
            {(artists ?? []).map((artist, i) => (
              <li
                key={artist.artist_name}
                className={styles.trackRow}
              >
                <span className={styles.trackRank} role="img" aria-label={`Rank ${formatRank(i)}`}>
                  {formatRank(i)}
                </span>
                <CoverArt
                  kind="artist"
                  id={artist.artist_name}
                  size={40}
                  rounded
                  className={styles.trackCoverFrame}
                  alt={`${artist.artist_name} — artist`}
                  src={artist.image_url ?? null}
                  fallbackTitle={artist.artist_name}
                  fallback={<Mic2 size={16} strokeWidth={1.5} />}
                />
                <div className={styles.trackInfo}>
                  <Link
                    href={`/artist/${encodeURIComponent(artist.artist_name)}`}
                    prefetch={false}
                    className={`${styles.trackName} entity-link`}
                  >
                    {artist.artist_name}
                  </Link>
                </div>
                <span className={styles.trackDuration}>
                  {artist.play_count.toLocaleString('en-US')} {artist.play_count === 1 ? 'play' : 'plays'}
                </span>
              </li>
            ))}
          </ol>
        </motion.div>
      )}
    </section>
  )
}
