/*
 * ⚠ ÖLÜ KOD (ölçüldü 2026-08-20, refine tur 2) — hiçbir yerden import
 * edilmiyor. Geçmişte kullanılmış (commit a745492), yerini başka yükleme desenleri
 * almış. `skeleton.module.css` CANLI — `skeleton.tsx` ve
 * `profile-skeleton.tsx` kullanıyor, o dosya silinmemeli.
 *
 * SİLİNMEDİ: dosya silme ayrı onay ister (project rules §6) ve bu bir refine
 * turu — iyileştirir, yeniden yazmaz. Efendim onaylarsa bu dosya ve
 * eşlik eden CSS'i kaldırılabilir.
 */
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
