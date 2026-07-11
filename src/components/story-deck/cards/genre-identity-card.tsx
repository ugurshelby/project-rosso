import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'
import type { RecapGenre } from '@/lib/recap/read'

interface GenreIdentityCardProps {
  periodLabel: string
  genreDistribution: RecapGenre[]
  /** payload.dominant_genre_share (0–1). Yoksa dağılımdan hesaplanır. */
  dominantShare?: number | null
  index: number
  total: number
}

/**
 * Kart 04 — Tür Kimliği. Swiss düzen (recap-redesign-spec):
 * tür adı taşan ölçekte + oran devasa + tür dağılımı barları.
 *
 * `genre_distribution` 8 tür taşıyor ama eski kart yalnız 1.'sinin ADINI
 * kullanıyordu — dağılımın tamamı çöpe gidiyordu. Artık gösteriliyor.
 */
export function GenreIdentityCard({
  periodLabel,
  genreDistribution,
  dominantShare,
  index,
  total,
}: GenreIdentityCardProps) {
  const dominant = genreDistribution[0] ?? null
  const totalWeight = genreDistribution.reduce((sum, g) => sum + g.weight, 0)

  const share =
    dominantShare ??
    (dominant && totalWeight > 0 ? dominant.weight / totalWeight : null)

  // "her N şarkıdan biri" — 1/share. share çok küçükse ifade anlamsızlaşır
  // (ör. %4 → "25 şarkıdan biri" kimseyi heyecanlandırmaz), o yüzden eşik koydum.
  const oneIn = share && share >= 0.1 ? Math.round(1 / share) : null
  const pct = share !== null && share !== undefined ? Math.round(share * 100) : null

  const bars = genreDistribution.slice(0, 5)

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominant?.genre ?? null} variant="genre" />
      <div className={styles.cardContent}>
        <div className={styles.genreGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · BASKIN TÜR</span>

          <div className={styles.genreHeroWrap}>
            <div className={styles.genreName}>{dominant?.genre ?? 'henüz belirsiz'}</div>
          </div>

          {oneIn !== null ? (
            <div className={styles.genreRatio}>
              <span className={styles.genreRatioNum}>1/{oneIn}</span>
              <span className={styles.genreRatioText}>
                Dinlediğin her {oneIn} şarkıdan biri bu türdendi.
              </span>
            </div>
          ) : (
            pct !== null && (
              <div className={styles.genreRatio}>
                <span className={styles.genreRatioNum}>%{pct}</span>
                <span className={styles.genreRatioText}>
                  Dinlemenin bu kadarı bu türdendi.
                </span>
              </div>
            )
          )}

          {bars.length > 1 && totalWeight > 0 && (
            <div className={`${styles.genreBars} ${styles.glass}`}>
              {bars.map((g, i) => {
                const gPct = Math.round((g.weight / totalWeight) * 100)
                return (
                  <div className={styles.genreBarRow} key={g.genre}>
                    <div>
                      <div className={styles.genreBarLabel}>{g.genre}</div>
                      <div className={styles.genreBarTrack}>
                        <div
                          className={`${styles.genreBarFill} ${i === 0 ? styles.genreBarFillTop : ''}`}
                          style={{ width: `${Math.max(2, gPct)}%` }}
                        />
                      </div>
                    </div>
                    <span className={styles.genreBarPct}>%{gPct}</span>
                  </div>
                )
              })}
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
