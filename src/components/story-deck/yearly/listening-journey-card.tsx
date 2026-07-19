import { resolveGenreGradient } from '@/lib/genre/genre-palettes'
import type { ListeningJourneySegment } from '@/lib/recap/yearly-narratives'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface ListeningJourneyCardProps {
  periodLabel: string
  segments: ListeningJourneySegment[]
  index: number
  total: number
}

/**
 * Yıllık Recap — Listening Journey (spec §B.3). 12 ay AYRI AYRI LİSTELENMEZ —
 * tek yatay timeline, her ay dominant türünün rengiyle boyanır.
 *
 * FAZ C (2026-07-19): özet cümle (describeListeningJourney) kaldırıldı —
 * kart artık yalnız veriyi (tür-geçiş şeridi) gösterir.
 */
export function ListeningJourneyCard({
  periodLabel,
  segments,
  index,
  total,
}: ListeningJourneyCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="twilight-terraced-hills-monolith" alt="Listening Journey" />
      <div className={styles.cardContent}>
        <div className={`${yearlyStyles.journeyGrid} ${yearlyStyles.journeyGridCentered}`}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · YOLCULUĞUN</span>

          <div className={yearlyStyles.timelineWrap}>
            <div className={yearlyStyles.timeline}>
              {segments.map((seg) => {
                const g = resolveGenreGradient(seg.genre)
                const widthPct = ((seg.endMonth - seg.startMonth + 1) / 12) * 100
                return (
                  <div
                    key={`${seg.genre}-${seg.startMonth}`}
                    className={yearlyStyles.timelineSegment}
                    style={{ width: `${widthPct}%`, background: g.colorBottom }}
                    title={seg.genre}
                  >
                    <span className={yearlyStyles.timelineLabel}>{seg.genre}</span>
                  </div>
                )
              })}
            </div>
          </div>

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
