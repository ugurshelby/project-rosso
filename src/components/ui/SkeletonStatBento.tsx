/*
 * ⚠ ÖLÜ KOD (ölçüldü 2026-08-20, refine tur 2) — hiçbir yerden import
 * edilmiyor. `SkeletonCard` ile aynı durumda — bkz. o dosyadaki not.
 *
 * SİLİNMEDİ: dosya silme ayrı onay ister (project rules §6) ve bu bir refine
 * turu — iyileştirir, yeniden yazmaz. Efendim onaylarsa bu dosya ve
 * eşlik eden CSS'i kaldırılabilir.
 */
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
