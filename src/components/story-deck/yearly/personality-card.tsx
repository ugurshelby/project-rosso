import type { PersonalityResult } from '@/lib/recap/yearly-narratives'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface PersonalityCardProps {
  periodLabel: string
  tags: PersonalityResult[]
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 11 — Music Personality (spec §B.11). v1 kapsamı 4
 * ölçülebilir etiket (Night Owl/Explorer/Repeat Listener/Genre Hopper) —
 * Album Explorer ve Mainstream/Offbeat canlı testte veri kaynağı olmadığı
 * için (tracks.album boş, mainstream_ness NULL) v1'de gösterilmiyor.
 */
export function PersonalityCard({ periodLabel, tags, index, total }: PersonalityCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="purple-flower-red-background" alt="Music Personality" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.personalityGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · KİMLİĞİN</span>

          {tags.length > 0 ? (
            <div className={yearlyStyles.personalityTags}>
              {tags.map((t) => (
                <span className={yearlyStyles.personalityTag} key={t.tag}>
                  {t.label}
                </span>
              ))}
            </div>
          ) : (
            <p className={yearlyStyles.peakSub}>Bu yıl için yeterli veri yok.</p>
          )}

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
