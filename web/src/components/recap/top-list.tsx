'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Disc3, Mic2 } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { CoverArt } from '@/components/media/cover-art'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useT } from '@/lib/i18n/provider'
import { cleanTrackTitle } from '@/lib/recap/clean-title'
import styles from './listening-card.module.css'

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
  /** Dönem değişiminde yumuşak yenileme geçişi tetikler (seçili Track/Artist modunu korur). */
  periodKey?: string
}

function formatRank(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function TopList({ tracks, artists, periodKey = 'default' }: TopListProps) {
  const [mode, setMode] = useState<'tracks' | 'artists'>('tracks')
  const [direction, setDirection] = useState<1 | -1>(1)
  const reduced = useReducedMotion()
  const showToggle = artists && artists.length > 0
  const { t, tp } = useT()
  const maxRows = Math.max(tracks.length, artists?.length ?? 0)

  function handleModeChange(next: 'tracks' | 'artists') {
    if (next === mode) return
    setDirection(next === 'artists' ? 1 : -1)
    setMode(next)
  }

  return (
    <section className={styles.section} aria-label={t('recap.topList.ariaLabel')}>
      <div className={styles.sectionHeader}>
        <p className={styles.sectionEyebrow}>{t('recap.topList.eyebrow')}</p>
        {showToggle && (
          <SegmentedControl
            layoutId="dashboard-toplist-pill"
            ariaLabel={t('recap.topList.viewAriaLabel')}
            value={mode}
            onChange={handleModeChange}
            options={[
              { value: 'tracks', label: t('recap.topList.trackTab'), icon: <Disc3 size={12} strokeWidth={1.5} aria-hidden /> },
              { value: 'artists', label: t('recap.topList.artistTab'), icon: <Mic2 size={12} strokeWidth={1.5} aria-hidden /> },
            ]}
          />
        )}
      </div>

      {/* Sabit min-height + overflow-anchor: none → sayfa en alttayken Tracks ↔ Artists geçişinde 0px scroll sıçraması */}
      <div
        className={styles.topListStage}
        style={maxRows > 0 ? { minHeight: `${maxRows * 66}px` } : undefined}
      >
        {mode === 'tracks' ? (
          <motion.div
            key={`tracks-${periodKey}`}
            initial={reduced ? false : { opacity: 0, x: direction * 12, y: 2 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <ol className={styles.trackList}>
              {tracks.map((track, i) => {
                const trackName = track.raw_track_name ? cleanTrackTitle(track.raw_track_name) : track.raw_track_name
                return (
                  <motion.li
                    key={track.track_id ?? `${track.raw_track_name}-${i}`}
                    className={styles.trackRow}
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { duration: 0.2, delay: Math.min(i * 0.024, 0.1), ease: [0.16, 1, 0.3, 1] }
                    }
                  >
                    <span className={styles.trackRank} role="img" aria-label={t('recap.topList.rankAriaLabel', { rank: formatRank(i) })}>
                      {formatRank(i)}
                    </span>
                    {track.track_id ? (
                      <CoverArt
                        kind="track"
                        id={track.track_id}
                        size={40}
                        className={styles.trackCoverFrame}
                        alt={trackName ?? t('recap.topList.trackCoverAlt')}
                        src={track.image_url ?? null}
                        fallbackTitle={trackName ?? undefined}
                        fallbackSubtitle={track.raw_artist_name ?? undefined}
                        fallback={<Disc3 size={16} strokeWidth={1.5} />}
                      />
                    ) : (
                      <div className={styles.trackCoverPlaceholder} aria-hidden="true" />
                    )}
                    <div className={styles.trackInfo}>
                      {track.track_id ? (
                        <Link href={`/track/${track.track_id}`} prefetch={false} className={`${styles.trackName} entity-link`} title={trackName ?? undefined}>
                          {trackName ?? '---'}
                        </Link>
                      ) : (
                        <span className={styles.trackName} title={trackName ?? undefined}>{trackName ?? '---'}</span>
                      )}
                      {track.raw_artist_name ? (
                        <Link
                          href={`/artist/${encodeURIComponent(track.raw_artist_name)}`}
                          prefetch={false}
                          className={`${styles.trackArtist} entity-link`}
                          title={track.raw_artist_name}
                        >
                          {track.raw_artist_name}
                        </Link>
                      ) : (
                        <span className={styles.trackArtist}>---</span>
                      )}
                    </div>
                    <span className={styles.trackDuration}>
                      {tp('recap.topList.playsCount', track.play_count)}
                    </span>
                  </motion.li>
                )
              })}
            </ol>
          </motion.div>
        ) : (
          <motion.div
            key={`artists-${periodKey}`}
            initial={reduced ? false : { opacity: 0, x: direction * 12, y: 2 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={reduced ? { duration: 0 } : { duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <ol className={styles.trackList}>
              {(artists ?? []).map((artist, i) => (
                <motion.li
                  key={artist.artist_name}
                  className={styles.trackRow}
                  initial={reduced ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { duration: 0.2, delay: Math.min(i * 0.024, 0.1), ease: [0.16, 1, 0.3, 1] }
                  }
                >
                  <span className={styles.trackRank} role="img" aria-label={t('recap.topList.rankAriaLabel', { rank: formatRank(i) })}>
                    {formatRank(i)}
                  </span>
                  <CoverArt
                    kind="artist"
                    id={artist.artist_name}
                    size={40}
                    rounded
                    className={styles.artistAvatarFrame}
                    alt={t('recap.topList.artistAlt', { name: artist.artist_name })}
                    src={artist.image_url ?? null}
                    fallbackTitle={artist.artist_name}
                    fallback={<Mic2 size={16} strokeWidth={1.5} />}
                  />
                  <div className={styles.trackInfo}>
                    <Link
                      href={`/artist/${encodeURIComponent(artist.artist_name)}`}
                      prefetch={false}
                      className={`${styles.trackName} entity-link`}
                      title={artist.artist_name}
                    >
                      {artist.artist_name}
                    </Link>
                  </div>
                  <span className={styles.trackDuration}>
                    {tp('recap.topList.playsCount', artist.play_count)}
                  </span>
                </motion.li>
              ))}
            </ol>
          </motion.div>
        )}
      </div>
    </section>
  )
}
