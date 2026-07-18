import { HighlightedGenreText } from '../highlighted-genre-text'
import type { TextSegment } from '@/lib/recap/yearly-narratives'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface YearStoryCardProps {
  periodLabel: string
  storySentences: TextSegment[][]
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 2 — Yılın Hikâyesi (spec §B.2). Görsel yok, tipografi
 * ağırlıklı — kural-tabanlı 2-3 cümle (AI yok, src/lib/recap/yearly-narratives.ts).
 *
 * 2026-07-18 (Efendim: "tek blok halinde bırakılmış hissi veriyor, sayfaya
 * daha doğal ve dengeli biçimde dağıtılmalı") — tek paragraf yerine her
 * cümle kendi bloğunda, aralarında editoryal nefes payı var. Tür adı ve
 * sayısal değerler (örn. "220") HighlightedGenreText ile vurgulanır.
 */
export function YearStoryCard({ periodLabel, storySentences, index, total }: YearStoryCardProps) {
  return (
    <div className={styles.cardShell} style={{ background: '#0c0a14' }}>
      <div className={styles.cardContent}>
        <div className={`${yearlyStyles.storyGrid} ${yearlyStyles.storyGridCentered}`}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · HİKÂYEN</span>
          <div className={yearlyStyles.storySentences}>
            {storySentences.map((segments, i) => (
              <HighlightedGenreText key={i} segments={segments} className={yearlyStyles.storyText} />
            ))}
          </div>

          <div className={styles.cardFooter} style={{ width: '100%' }}>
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
