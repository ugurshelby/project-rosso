import type { RecapYearDiscovery } from '@/lib/recap/read'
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

/**
 * Yıllık Recap Kart 9 — Discovery (spec §B.9). Büyük rakamlarla sunulur.
 *
 * 2026-07-18 (Efendim: "el temalı arka plan görsel dilliyle uyumlu
 * görünmüyor, arka planda herhangi bir görsel kullanılmamalı") —
 * StaticArtBackground kaldırıldı, kart artık sade/koyu zeminde, tamamen
 * tipografi + glassmorphism metrik kartlarına dayanıyor.
 */
export function DiscoveryCard({ periodLabel, discovery, index, total }: DiscoveryCardProps) {
  return (
    <div className={styles.cardShell} style={{ background: '#0a0c10' }}>
      <div className={styles.cardContent}>
        <div className={yearlyStyles.discoveryGridCentered}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · KEŞFİN</span>

          <div className={yearlyStyles.discoveryStats}>
            <div className={`${yearlyStyles.discoveryStat} ${styles.glass}`}>
              <p className={yearlyStyles.discoveryNum}>{nf.format(discovery?.new_artist_count ?? 0)}</p>
              <p className={yearlyStyles.discoveryLabel}>yeni sanatçı</p>
            </div>
            <div className={`${yearlyStyles.discoveryStat} ${styles.glass}`}>
              <p className={yearlyStyles.discoveryNum}>{nf.format(discovery?.new_track_count ?? 0)}</p>
              <p className={yearlyStyles.discoveryLabel}>yeni şarkı</p>
            </div>
            {(discovery?.new_genre_count ?? 0) > 0 && (
              <div className={`${yearlyStyles.discoveryStat} ${styles.glass}`}>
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
