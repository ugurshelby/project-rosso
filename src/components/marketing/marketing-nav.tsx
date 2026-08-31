import Link from 'next/link'
import { cn } from '@/lib/cn'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingNav() {
  return (
    <nav className={styles.nav} aria-label="Site menüsü">
      <Link href="/" className={styles.brand}>
        <span className={styles.brandMark} aria-hidden>
          <span className={styles.brandDot} />
        </span>
        ROSSO
      </Link>
      <div className={styles.navLinks}>
        <Link href="/help" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Yardım
        </Link>
        <Link href="/privacy" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Gizlilik
        </Link>
        <Link href="/login" prefetch={false} className={styles.navCta}>
          Giriş yap
        </Link>
      </div>
    </nav>
  )
}
