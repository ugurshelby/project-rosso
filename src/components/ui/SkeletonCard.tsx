import styles from './skeleton.module.css'
import { cn } from '@/lib/cn'

interface SkeletonCardProps {
  className?: string
}

export function SkeletonCard({ className }: SkeletonCardProps) {
  return (
    <div className={cn(styles.card, className)} aria-hidden>
      <div className={styles.cardHeader} />
      <div className={styles.cardBody} />
      <div className={styles.cardFooter} />
    </div>
  )
}
