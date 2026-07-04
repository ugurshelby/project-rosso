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
        <Link href="/pricing" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Fiyatlandırma
        </Link>
        <Link href="/blog" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Blog
        </Link>
        <Link href="/login" className={styles.navLink}>
          Giriş yap
        </Link>
        <Link href="/register" className={styles.navCta}>
          Rosso&apos;yu dene
        </Link>
      </div>
    </nav>
  )
}
