/*
 * ⚠ ÖLÜ KOD (ölçüldü 2026-08-20, refine tur 2) — hiçbir yerden import
 * edilmiyor. `social/match-tab.tsx` aynı işi kendi yerel `EmptyState`'iyle yapıyor;
 * o sürüm kesikli çerçeveli KART (sekme içi), bu sürüm geniş boşluklu TAM
 * SAYFA boş ekranı — yani kopya değil, farklı bağlam. Ama bu dosyayı
 * kimse çağırmıyor. Eşlik eden `empty-state.module.css` de yalnız buradan
 * kullanılıyor, yani ikisi birlikte yetim.
 *
 * SİLİNMEDİ: dosya silme ayrı onay ister (project rules §6) ve bu bir refine
 * turu — iyileştirir, yeniden yazmaz. Efendim onaylarsa bu dosya ve
 * eşlik eden CSS'i kaldırılabilir.
 */
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import styles from './empty-state.module.css'

export interface EmptyStateProps {
  icon: LucideIcon
  title: string
  description: string
  /** Tek amber CTA (design.md §8). */
  action?: { label: string; href: string }
}

/** Boş ekran — davet eder, üzülmez (design.md §8). */
export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className={styles.wrapper}>
      <Icon className={styles.icon} size={64} strokeWidth={1.25} aria-hidden />
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      {action && (
        <Link href={action.href} className={styles.cta}>
          {action.label}
        </Link>
      )}
    </div>
  )
}
