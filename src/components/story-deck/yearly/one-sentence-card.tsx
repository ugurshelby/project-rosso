import { HighlightedGenreText } from '../highlighted-genre-text'
import type { TextSegment } from '@/lib/recap/yearly-narratives'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface OneSentenceCardProps {
  periodLabel: string
  segments: TextSegment[]
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 13 — Your Year in One Sentence (spec §B.13). Şablon
 * havuzu + doldurma, büyük paylaşılabilir tipografi.
 *
 * 2026-07-18 (Efendim: "içerik ortaya hizalanmalı", "tür isimleri kendi
 * resmi renkleriyle vurgulanmalı") — Satürn arka planı korunuyor.
 */
export function OneSentenceCard({ periodLabel, segments, index, total }: OneSentenceCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="pastel-pink-ringed-planet" alt="Your Year in One Sentence" />
      <div className={styles.cardContent}>
        <div className={`${yearlyStyles.oneSentenceGrid} ${yearlyStyles.oneSentenceGridCentered}`}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · TEK CÜMLEDE</span>

          <HighlightedGenreText segments={segments} className={yearlyStyles.oneSentenceText} />

          <div className={styles.cardFooter} style={{ width: '100%' }}>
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
