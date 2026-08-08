import styles from './catalog-detail.module.css'

const NF = new Intl.NumberFormat('tr-TR')

export function formatDate(iso: string | null): string | null {
  if (!iso) return null
  return new Date(iso).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Dakikayı insan diline çevirir: 565 → "9s 25dk". */
export function formatMinutes(mins: number): string {
  if (mins < 60) return `${NF.format(mins)} dk`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${NF.format(h)} saat` : `${NF.format(h)}s ${m}dk`
}

interface Stat {
  label: string
  value: string
}

/**
 * "Senin bu şarkıyla/sanatçıyla hikâyen" — dinleme istatistikleri.
 * Değeri olmayan istatistik GÖSTERİLMEZ (uydurma sayı yok).
 */
export function ListeningStats({ stats }: { stats: Stat[] }) {
  if (stats.length === 0) return null

  return (
    <div className={styles.statGrid}>
      {stats.map((s) => (
        <div className={styles.statCard} key={s.label}>
          <div className={styles.statValue}>{s.value}</div>
          <div className={styles.statLabel}>{s.label}</div>
        </div>
      ))}
    </div>
  )
}

type TimelineBucket = 'day' | 'week' | 'month' | 'quarter'

interface TimelineProps {
  points: { month: string; plays: number; bucket_type?: TimelineBucket }[]
}

/**
 * Dinleme ritmi — ADAPTİF (KATMAN 5). Eskiden `points.length < 2` ile gizleniyordu
 * → yeni keşifler (tek kova) hiç görünmüyordu. Artık tek kova da gösterilir
 * (bir bar tek başına da bilgi taşır). Eksen etiketi kova genişliğine göre biçimlenir.
 */
export function ListeningTimeline({ points }: TimelineProps) {
  if (points.length === 0) return null

  const max = Math.max(...points.map((p) => p.plays))
  if (max === 0) return null

  const bucket: TimelineBucket = points[0]?.bucket_type ?? 'month'

  // Kova genişliğine göre eksen etiketi.
  const label = (iso: string) => {
    const d = new Date(iso)
    switch (bucket) {
      case 'day':
        return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
      case 'week':
        return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })
      case 'quarter': {
        const q = Math.floor(d.getMonth() / 3) + 1
        return `Ç${q} ${String(d.getFullYear()).slice(2)}`
      }
      case 'month':
      default:
        return d.toLocaleDateString('tr-TR', { month: 'short', year: '2-digit' })
    }
  }

  const first = points[0]!
  const last = points[points.length - 1]!

  return (
    <div className={styles.timeline}>
      <div className={styles.timelineBars} aria-hidden>
        {points.map((p) => (
          <div
            key={p.month}
            className={styles.timelineBar}
            style={{ height: `${Math.max(3, (p.plays / max) * 100)}%` }}
            title={`${label(p.month)}: ${NF.format(p.plays)} dinleme`}
          />
        ))}
      </div>
      <div className={styles.timelineAxis}>
        <span>{label(first.month)}</span>
        {points.length > 1 && <span>{label(last.month)}</span>}
      </div>
    </div>
  )
}
