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
 * Kart 03 — Top Şarkı + Sanatçı. Bento asimetrik ızgara (recap-redesign-spec):
 * kartın üst yarısını kaplayan DEV albüm kapağı + altında 3 sanatçı kendi
 * kutusunda. Eski sürümde kapak 84px'lik bir küçük kareydi ve sanatçılar
 * sıkışık dikey bir listeydi.
 */
export function TopTracksArtistsCard({
  periodLabel,
  topTracks,
  topArtists,
  dominantGenre,
  index,
  total,
}: TopTracksArtistsCardProps) {
  const heroTrack = topTracks[0]
  const artists = topArtists.slice(0, 3)

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="top" />
      <div className={styles.cardContent}>
        <div className={styles.topGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · EN ÇOK ÇALINAN</span>

          {heroTrack && (
            <div className={styles.topHeroBento}>
              {heroTrack.track_id ? (
                <CoverArt
                  kind="track"
                  id={heroTrack.track_id}
                  size={640}
                  alt=""
                  className={styles.topHeroCoverFill}
                  fallback={<Disc3 size={64} strokeWidth={1} color="rgba(255,255,255,0.5)" />}
                />
              ) : (
                <Disc3 size={64} strokeWidth={1} color="rgba(255,255,255,0.5)" />
              )}
              <div className={styles.topHeroVeil} />
              <div className={styles.topHeroCaption}>
                <div className={styles.topHeroEyebrow}>01 · ŞARKI</div>
                <div className={styles.topHeroName}>{heroTrack.title ?? '—'}</div>
                <div className={styles.topHeroArtist}>{heroTrack.artist ?? '—'}</div>
              </div>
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
                      size={96}
                      rounded
                      alt=""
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
