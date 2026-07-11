import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'

interface VolumeCardProps {
  periodLabel: string
  totalMinutes: number
  trackCount: number
  artistCount: number
  dominantGenre: string | null
  index: number
  total: number
}

function formatMinutes(mins: number): string {
  return mins.toLocaleString('tr-TR')
}

/** Kart 02 — Hacim. rosso-recap-module.md §2.1/§3.1 madde 2. */
export function VolumeCard({
  periodLabel,
  totalMinutes,
  trackCount,
  artistCount,
  dominantGenre,
  index,
  total,
}: VolumeCardProps) {
  const days = Math.round(totalMinutes / 1440)
  const frame =
    totalMinutes === 0
      ? 'Bu dönem sessiz geçti.'
      : days >= 1
        ? `${formatMinutes(totalMinutes)} dakika — yaklaşık ${days} tam gün müzik.`
        : `${formatMinutes(totalMinutes)} dakika müzik.`

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} />
      <div className={styles.cardContent}>
        <span className={styles.cardEyebrow}>RECAP · {periodLabel.toUpperCase()}</span>
        <div className={`${styles.cardHero} ${styles.cardHeroSmall}`} style={{ fontVariantNumeric: 'tabular-nums' }}>
          <span className={styles.cardHeroLabel}>HACİM</span>
          {formatMinutes(totalMinutes)}
          <span style={{ fontSize: '0.5em', color: 'rgba(255,255,255,0.6)', marginLeft: 6 }}>dk</span>
        </div>
        <p className={styles.cardFrame}>{frame}</p>
        <p className={styles.cardFrame} style={{ marginTop: 4, opacity: 0.7 }}>
          {trackCount.toLocaleString('tr-TR')} şarkı · {artistCount.toLocaleString('tr-TR')} sanatçı
        </p>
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
