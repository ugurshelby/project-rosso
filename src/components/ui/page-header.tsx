import styles from './page-header.module.css'

export interface PageHeaderProps {
  title: string
  subtitle?: string
}

/** Sayfa başlığı — boyut/kontrastla hiyerarşi (design.md §3, design-rules §2). */
export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
    </header>
  )
}
