import styles from './progress-ring.module.css'

export interface ProgressRingProps {
  /** 0-100 arası ilerleme. */
  percent: number
  /** Ortada gösterilecek alt metin (örn. "67.420 event"). */
  caption?: string
  size?: number
}

/**
 * Export işleme ilerleme halkası (design.md §8).
 * Amber ring; %100'de yeşile geçer (Zirve-Son Kuralı — kasıtlı an).
 */
export function ProgressRing({ percent, caption, size = 140 }: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, percent))
  const stroke = 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (clamped / 100) * circumference
  const done = clamped >= 100

  return (
    <div className={styles.wrapper} role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className={styles.svg}>
        <circle
          className={styles.track}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          fill="none"
        />
        <circle
          className={done ? styles.progressDone : styles.progress}
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div className={styles.center}>
        <span className={styles.percent}>%{Math.round(clamped)}</span>
        {caption && <span className={styles.caption}>{caption}</span>}
      </div>
    </div>
  )
}
