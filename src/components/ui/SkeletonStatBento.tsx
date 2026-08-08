import styles from './skeleton.module.css'
import { cn } from '@/lib/cn'

interface SkeletonStatBentoProps {
  className?: string
}

export function SkeletonStatBento({ className }: SkeletonStatBentoProps) {
  return (
    <div className={cn(styles.statBento, className)} aria-hidden>
      <div className={styles.statValue} />
      <div className={styles.statLabel} />
    </div>
  )
}
