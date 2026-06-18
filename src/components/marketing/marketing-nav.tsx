import Link from 'next/link'
import { Disc3 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingNav() {
  return (
    <nav className={styles.nav} aria-label="Site menüsü">
      <Link href="/" className={styles.brand}>
        <Disc3 className={styles.brandMark} size={22} aria-hidden />
        Rosso
      </Link>
      <div className={styles.navLinks}>
        <Link href="/pricing" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Fiyatlandırma
        </Link>
        <Link href="/blog" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Blog
        </Link>
        <ThemeToggle />
        <Link href="/login" className={styles.navLink}>
          Giriş yap
        </Link>
        <Link href="/register" className={styles.navCta}>
          Ücretsiz başla
        </Link>
      </div>
    </nav>
  )
}
