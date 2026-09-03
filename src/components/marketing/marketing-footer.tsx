import Link from 'next/link'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <span className={styles.footerNote}>© 2026 Rosso — your music history</span>
        <div className={styles.footerLinks}>
          <Link href="/privacy" className={styles.footerLink}>
            Privacy
          </Link>
          <Link href="/help" className={styles.footerLink}>
            Help
          </Link>
          <Link href="/login" prefetch={false} className={styles.footerLink}>
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  )
}
