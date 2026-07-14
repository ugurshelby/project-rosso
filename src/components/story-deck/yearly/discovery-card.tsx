import type { RecapYearDiscovery } from '@/lib/recap/read'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface DiscoveryCardProps {
  periodLabel: string
  discovery: RecapYearDiscovery | null
  index: number
  total: number
}

const nf = new Intl.NumberFormat('tr-TR')
const MONTH_NAMES_TR = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

/** Yıllık Recap Kart 9 — Discovery (spec §B.9). Büyük rakamlarla sunulur. */
export function DiscoveryCard({ periodLabel, discovery, index, total }: DiscoveryCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="hand-blue-light-streak" alt="Discovery" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.discoveryGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · KEŞFİN</span>

          <div className={yearlyStyles.discoveryStats}>
            <div>
              <p className={yearlyStyles.discoveryNum}>{nf.format(discovery?.new_artist_count ?? 0)}</p>
              <p className={yearlyStyles.discoveryLabel}>yeni sanatçı</p>
            </div>
            <div>
              <p className={yearlyStyles.discoveryNum}>{nf.format(discovery?.new_track_count ?? 0)}</p>
              <p className={yearlyStyles.discoveryLabel}>yeni şarkı</p>
            </div>
            {(discovery?.new_genre_count ?? 0) > 0 && (
              <div>
                <p className={yearlyStyles.discoveryNum}>{nf.format(discovery!.new_genre_count)}</p>
                <p className={yearlyStyles.discoveryLabel}>yeni tür</p>
              </div>
            )}
          </div>

          {discovery?.peak_discovery_month != null && (
            <p className={yearlyStyles.discoveryCaption}>
              En çok keşif yaptığın ay: {MONTH_NAMES_TR[discovery.peak_discovery_month - 1]}
            </p>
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
