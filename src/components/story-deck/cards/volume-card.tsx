import { GenreGeometryField } from '../genre-geometry-field'
import styles from '../story-deck.module.css'

interface VolumeCardProps {
  periodLabel: string
  totalMinutes: number
  trackCount: number
  artistCount: number
  dominantGenre: string | null
  /** 24 elemanlı saatlik dağılım (Europe/Istanbul). */
  hourly?: number[]
  /** hourly zirvesi (0–23). payload'da yoksa hourly'den türetilir. */
  peakHour?: number | null
  index: number
  total: number
}

const NF = new Intl.NumberFormat('tr-TR')

/** Zirve saati insan diline çevirir. Uydurma yok — sadece saati adlandırır. */
function partOfDay(hour: number): string {
  if (hour >= 5 && hour < 12) return 'sabah'
  if (hour >= 12 && hour < 17) return 'öğleden sonra'
  if (hour >= 17 && hour < 22) return 'akşam'
  return 'gece'
}

/**
 * Kart 02 — Hacim. Swiss düzen (recap-redesign-spec):
 * devasa rakam + gün ritmi görselleştirmesi.
 *
 * `hourly` verisi build_recap'te hep hesaplanıyordu ama hiçbir kartta
 * gösterilmiyordu — spec "bu süreyi görselleştir" diyor, kaynak zaten elimizde.
 */
export function VolumeCard({
  periodLabel,
  totalMinutes,
  trackCount,
  artistCount,
  dominantGenre,
  hourly,
  peakHour,
  index,
  total,
}: VolumeCardProps) {
  const days = Math.round(totalMinutes / 1440)
  const human =
    totalMinutes === 0
      ? 'Bu dönem sessiz geçti.'
      : days >= 1
        ? `Yaklaşık ${NF.format(days)} tam gün müzik.`
        : 'Bir günden az, ama başlangıç.'

  // hourly güvenilir mi? (24 eleman + en az bir dolu kova)
  const bars = hourly?.length === 24 ? hourly : null
  const max = bars ? Math.max(...bars) : 0
  const peak = peakHour ?? (bars && max > 0 ? bars.indexOf(max) : null)

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="volume" />
      <div className={styles.cardContent}>
        <div className={styles.volumeGrid}>
          <span className={styles.tag}>HACİM · {periodLabel.toUpperCase()}</span>

          <div className={styles.volumeHeroWrap}>
            <div className={styles.volumeNumber}>{NF.format(totalMinutes)}</div>
            <div className={styles.volumeUnit}>dakika</div>
            <p className={styles.volumeHuman}>{human}</p>
          </div>

          <div className={styles.volumeStats}>
            <div className={`${styles.statBox} ${styles.glass}`}>
              <div className={styles.statNum}>{NF.format(trackCount)}</div>
              <div className={styles.statLabel}>şarkı</div>
            </div>
            <div className={`${styles.statBox} ${styles.glass}`}>
              <div className={styles.statNum}>{NF.format(artistCount)}</div>
              <div className={styles.statLabel}>sanatçı</div>
            </div>
          </div>

          {bars && max > 0 && (
            <div className={`${styles.rhythmBlock} ${styles.rhythmBlockAccent}`}>
              <div className={styles.rhythmLabel}>Gün ritmi</div>
              <div className={styles.rhythmBars}>
                {bars.map((mins, hour) => (
                  <div
                    key={hour}
                    className={`${styles.rhythmBar} ${hour === peak ? styles.rhythmBarPeak : ''}`}
                    style={{ height: `${Math.max(4, (mins / max) * 100)}%` }}
                  />
                ))}
              </div>
              <div className={styles.rhythmAxis}>
                <span>00</span>
                <span>06</span>
                <span>12</span>
                <span>18</span>
                <span>23</span>
              </div>
              {peak !== null && (
                <div className={styles.rhythmCaption}>
                  En çok {String(peak).padStart(2, '0')}:00 — {partOfDay(peak)} dinleyicisi.
                </div>
              )}
            </div>
          )}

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
