import { Disc3 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'
import type { RecapTopTrack } from '@/lib/recap/read'

interface TopSongsCardProps {
  periodLabel: string
  topTracks: RecapTopTrack[]
  dominantGenre: string | null
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 4 — Top Songs (spec §B.4). Aylık Top kartındaki podyum
 * deseninin AYRI bir kartı — spec Top Songs/Top Artists'i iki farklı numaralı
 * kart olarak listeliyor ("her kart tek fikir taşır" ilkesi).
 */
export function TopSongsCard({ periodLabel, topTracks, dominantGenre, index, total }: TopSongsCardProps) {
  const [first, second, third] = topTracks

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="top" />
      <div className={styles.cardContent}>
        <div className={styles.topGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · YILIN ŞARKILARI</span>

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

          {topTracks.length > 3 && (
            <ul className={styles.topSongsRest}>
              {topTracks.slice(3, 5).map((t) => (
                <li key={t.track_id ?? t.title} className={styles.topSongsRestRow}>
                  <span className={styles.topSongsRestRank}>{String(t.rank).padStart(2, '0')}</span>
                  <span className={styles.topSongsRestTitle}>{t.title ?? '—'}</span>
                  <span className={styles.topSongsRestArtist}>{t.artist ?? '—'}</span>
                </li>
              ))}
            </ul>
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
