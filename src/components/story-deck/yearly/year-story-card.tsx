import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface YearStoryCardProps {
  periodLabel: string
  story: string
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 2 — Yılın Hikâyesi (spec §B.2). Görsel yok, tipografi
 * ağırlıklı — kural-tabanlı 3-4 cümle (AI yok, src/lib/recap/yearly-narratives.ts).
 */
export function YearStoryCard({ periodLabel, story, index, total }: YearStoryCardProps) {
  return (
    <div className={styles.cardShell} style={{ background: '#0c0a14' }}>
      <div className={styles.cardContent}>
        <div className={yearlyStyles.storyGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · HİKÂYEN</span>
          <p className={yearlyStyles.storyText}>{story}</p>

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
