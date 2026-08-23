import Link from 'next/link'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span className={styles.footerNote}>© 2026 Rosso — müzik geçmişin</span>
        <div className={styles.footerLinks}>
          <Link href="/pricing" className={styles.footerLink}>
            Fiyatlandırma
          </Link>
          <Link href="/blog" className={styles.footerLink}>
            Blog
          </Link>
          <Link href="/privacy" className={styles.footerLink}>
            Gizlilik
          </Link>
          <Link href="/login" prefetch={false} className={styles.footerLink}>
            Giriş yap
          </Link>
        </div>
      </div>
    </footer>
  )
}
