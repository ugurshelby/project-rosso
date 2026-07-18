import type { RecapYearPeakDay } from '@/lib/recap/read'
import { StaticArtBackground } from './static-art-background'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface PeakMomentsCardProps {
  periodLabel: string
  peakDay: RecapYearPeakDay | null
  index: number
  total: number
}

const nf = new Intl.NumberFormat('tr-TR')

function formatPeakDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })
  } catch {
    return iso
  }
}

/** Yıllık Recap Kart 8 — Peak Moments (spec §B.8). Tek büyük sayı odaklı. */
export function PeakMomentsCard({ periodLabel, peakDay, index, total }: PeakMomentsCardProps) {
  return (
    <div className={styles.cardShell}>
      <StaticArtBackground file="warm-sunset-lake-cactus" alt="Peak Moments" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.peakGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · ZİRVE GÜN</span>

          {peakDay?.peak_date ? (
            <>
              {/* 2026-07-18 (Efendim: "ekranın ana mesajı ilk saniyede
                  anlaşılmalı") — hero başlık en üstte, istatistikler onu
                  destekleyen kanıt olarak altta. */}
              <p className={yearlyStyles.peakHeadline}>{periodLabel} yılındaki en uzun müzik maratonun.</p>
              <p className={yearlyStyles.peakDate}>{formatPeakDate(peakDay.peak_date)}</p>
              <p className={yearlyStyles.peakMinutes}>{nf.format(peakDay.total_minutes ?? 0)}</p>
              <p className={yearlyStyles.peakUnit}>dakika</p>
              <p className={yearlyStyles.peakSub}>
                {nf.format(peakDay.track_count ?? 0)} şarkı · {nf.format(peakDay.artist_count ?? 0)} sanatçı
              </p>
            </>
          ) : (
            <p className={yearlyStyles.peakSub}>Bu yıl için yeterli veri yok.</p>
          )}

          {/* Bug fix (2026-07-18): diğer ortalı kartlarda (.closingGrid,
              .signatureGrid) cardFooter'a inline width:100% verilmişti,
              burada unutulmuştu — align-items:center altında footer
              içeriğine göre daralıp ortalanıyordu (ROSSO+sayaç birbirine
              yapışık görünüyordu). */}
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
