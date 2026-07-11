import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'
import type { RecapGenre } from '@/lib/recap/read'

interface GenreIdentityCardProps {
  periodLabel: string
  genreDistribution: RecapGenre[]
  index: number
  total: number
}

/** Kart 05 — Tür Kimliği. rosso-recap-module.md §2.1 madde 5. */
export function GenreIdentityCard({ periodLabel, genreDistribution, index, total }: GenreIdentityCardProps) {
  const dominant = genreDistribution[0] ?? null
  const totalWeight = genreDistribution.reduce((sum, g) => sum + g.weight, 0)
  const pct = dominant && totalWeight > 0 ? Math.round((dominant.weight / totalWeight) * 100) : null

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominant?.genre ?? null} />
      <div className={styles.cardContent}>
        <span className={styles.cardEyebrow}>
          {periodLabel.toUpperCase()} · 05 / TÜR KİMLİĞİ
        </span>
        <div className={styles.cardHero}>
          <span className={styles.cardHeroLabel}>BASKIN TÜR</span>
          {dominant?.genre ?? 'Henüz belirsiz'}
        </div>
        {pct !== null && (
          <p className={styles.cardFrame}>Dinlediğin her {Math.round(100 / pct)} şarkıdan biri bu türdendi.</p>
        )}
        <div className={styles.cardFooter}>
          <span className={styles.rossoMark}>ROSSO</span>
          <span className={styles.srcBadge}>
            {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  )
}
