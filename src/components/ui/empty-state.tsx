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
