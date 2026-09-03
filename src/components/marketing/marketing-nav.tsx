import Link from 'next/link'
import { cn } from '@/lib/cn'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingNav() {
  return (
    <nav className={styles.nav} aria-label="Site menu">
      <Link href="/" className={styles.brand}>
        <span className={styles.brandMark} aria-hidden>
          <span className={styles.brandDot} />
        </span>
        ROSSO
      </Link>
      <div className={styles.navLinks}>
        <Link href="/help" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Help
        </Link>
        <Link href="/privacy" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Privacy
        </Link>
        <Link href="/login" prefetch={false} className={styles.navCta}>
          Sign in
        </Link>
      </div>
    </nav>
  )
}
