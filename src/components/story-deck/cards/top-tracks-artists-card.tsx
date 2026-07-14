import { Disc3, Mic2 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'
import type { RecapTopTrack, RecapTopArtist } from '@/lib/recap/read'

interface TopTracksArtistsCardProps {
  periodLabel: string
  topTracks: RecapTopTrack[]
  topArtists: RecapTopArtist[]
  dominantGenre: string | null
  index: number
  total: number
}

/**
 * Kart 03 — Top Şarkı + Sanatçı. 2026-07-14 revizyonu (plan §6.4): tek şarkı
 * hero'su yerine TOP-3 PODYUM (ortada #1 büyük, yanlarda #2/#3 küçük) —
 * Journey'nin §5.4 birleşik kartıyla aynı desen. Altında top-3 sanatçı KARE
 * kartlarda (önceden dikdörtgen).
 */
export function TopTracksArtistsCard({
  periodLabel,
  topTracks,
  topArtists,
  dominantGenre,
  index,
  total,
}: TopTracksArtistsCardProps) {
  const [first, second, third] = topTracks
  const artists = topArtists.slice(0, 3)

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="top" />
      <div className={styles.cardContent}>
        <div className={styles.topGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · EN ÇOK ÇALINAN</span>

          {first && (
            <div className={styles.topPodium}>
              {second && (
                <div className={styles.topPodiumSide}>
                  {second.track_id ? (
                    <CoverArt
                      kind="track"
                      id={second.track_id}
                      size={96}
                      alt=""
                      className={styles.topPodiumCoverSide}
                      fallback={<Disc3 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />}
                    />
                  ) : (
                    <Disc3 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  )}
                  <span className={styles.topPodiumRank}>#2</span>
                  <span className={styles.topPodiumTitle}>{second.title ?? '—'}</span>
                  <span className={styles.topPodiumArtist}>{second.artist ?? '—'}</span>
                </div>
              )}

              <div className={styles.topPodiumCenter}>
                {first.track_id ? (
                  <CoverArt
                    kind="track"
                    id={first.track_id}
                    size={160}
                    alt=""
                    className={styles.topPodiumCoverCenter}
                    fallback={<Disc3 size={40} strokeWidth={1} color="rgba(255,255,255,0.5)" />}
                  />
                ) : (
                  <Disc3 size={40} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                )}
                <span className={styles.topPodiumRankCenter}>#1</span>
                <span className={styles.topPodiumTitleCenter}>{first.title ?? '—'}</span>
                <span className={styles.topPodiumArtist}>{first.artist ?? '—'}</span>
              </div>

              {third && (
                <div className={styles.topPodiumSide}>
                  {third.track_id ? (
                    <CoverArt
                      kind="track"
                      id={third.track_id}
                      size={96}
                      alt=""
                      className={styles.topPodiumCoverSide}
                      fallback={<Disc3 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />}
                    />
                  ) : (
                    <Disc3 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  )}
                  <span className={styles.topPodiumRank}>#3</span>
                  <span className={styles.topPodiumTitle}>{third.title ?? '—'}</span>
                  <span className={styles.topPodiumArtist}>{third.artist ?? '—'}</span>
                </div>
              )}
            </div>
          )}

          {artists.length > 0 && (
            <div className={styles.artistBentoRow}>
              {artists.map((artist) => (
                <div className={`${styles.artistBento} ${styles.glass}`} key={artist.rank}>
                  <div className={styles.artistAvatar}>
                    <CoverArt
                      kind="artist"
                      id={artist.name ?? ''}
                      size={52}
                      alt=""
                      className={styles.artistAvatarImg}
                      fallback={<Mic2 size={16} strokeWidth={1.5} color="#fff" />}
                    />
                  </div>
                  <span className={styles.artistRank}>
                    {String(artist.rank).padStart(2, '0')}
                  </span>
                  <span className={styles.artistName}>{artist.name ?? '—'}</span>
                </div>
              ))}
            </div>
          )}

          <div className={styles.cardFooter}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={styles.srcBadge}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
