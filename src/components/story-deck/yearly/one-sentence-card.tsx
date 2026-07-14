import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface OneSentenceCardProps {
  periodLabel: string
  sentence: string
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 13 — Your Year in One Sentence (spec §B.13). Şablon
 * havuzu + doldurma, büyük paylaşılabilir tipografi.
 */
export function OneSentenceCard({ periodLabel, sentence, index, total }: OneSentenceCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="pastel-pink-ringed-planet" alt="Your Year in One Sentence" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.oneSentenceGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · TEK CÜMLEDE</span>

          <p className={yearlyStyles.oneSentenceText}>{sentence}</p>

          <div className={styles.cardFooter}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={`${styles.srcBadge} ${styles.srcBadgeLight}`}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
