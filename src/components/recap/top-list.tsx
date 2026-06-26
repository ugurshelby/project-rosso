'use client'

import { useState } from 'react'
import styles from '@/app/(dashboard)/recap/recap.module.css'

interface TrackItem {
  raw_track_name: string | null
  raw_artist_name: string | null
  play_count: number
  total_ms: number
  album_image_url?: string | null
}

interface ArtistItem {
  artist_name: string
  play_count: number
  total_ms: number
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
    <section className={styles.section} aria-label="En çok dinlenen">
      <div className={styles.sectionHeader}>
        <p className={styles.sectionEyebrow}>En Çok Dinlenen</p>
        {showToggle && (
          <div
            className={styles.topListToggle}
            role="tablist"
            aria-label="Görünüm seç"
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
              Şarkı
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
              Sanatçı
            </button>
          </div>
        )}
      </div>

      {mode === 'tracks' ? (
        <ol className={styles.trackList}>
          {tracks.map((track, i) => (
            <li key={i} className={styles.trackRow}>
              <span className={styles.trackRank} aria-label={`Sıralama ${formatRank(i)}`}>
                {formatRank(i)}
              </span>
              {track.album_image_url ? (
                <img
                  src={track.album_image_url}
                  alt={`${track.raw_track_name ?? ''} albüm kapağı`}
                  className={styles.trackCover}
                  width={40}
                  height={40}
                  loading="lazy"
                />
              ) : (
                <div className={styles.trackCoverPlaceholder} aria-hidden="true" />
              )}
              <div className={styles.trackInfo}>
                <span className={styles.trackName}>{track.raw_track_name ?? '---'}</span>
                <span className={styles.trackArtist}>{track.raw_artist_name ?? '---'}</span>
              </div>
              <span className={styles.trackDuration}>
                {track.play_count.toLocaleString('tr-TR')} kez
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <ol className={styles.trackList}>
          {(artists ?? []).map((artist, i) => (
            <li key={i} className={styles.trackRow}>
              <span className={styles.trackRank} aria-label={`Sıralama ${formatRank(i)}`}>
                {formatRank(i)}
              </span>
              <div className={styles.trackCoverPlaceholder} aria-hidden="true" />
              <div className={styles.trackInfo}>
                <span className={styles.trackName}>{artist.artist_name}</span>
              </div>
              <span className={styles.trackDuration}>
                {artist.play_count.toLocaleString('tr-TR')} kez
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
