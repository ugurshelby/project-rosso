import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'

interface CoverCardProps {
  periodLabel: string
  fusionTitle: string
  frameSentence: string
  dominantGenre: string | null
  index: number
  total: number
}

/** Kart 01 — Kapak. rosso-recap-module.md §2.1/§3.1 madde 1. */
export function CoverCard({ periodLabel, fusionTitle, frameSentence, dominantGenre, index, total }: CoverCardProps) {
  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} />
      <div className={styles.cardContent}>
        <span className={styles.cardEyebrow}>RECAP · {periodLabel.toUpperCase()}</span>
        <div className={styles.cardHero}>
          <span className={styles.cardHeroLabel}>KAPAK</span>
          {fusionTitle}
        </div>
        <p className={styles.cardFrame}>{frameSentence}</p>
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
