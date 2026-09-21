import Link from 'next/link'
import Image from 'next/image'
import { cn } from '@/lib/cn'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingNav() {
  return (
    <nav className={styles.nav} aria-label="Site menüsü">
      <Link href="/" className={styles.brand}>
        <span className={styles.brandMark} aria-hidden>
          <Image
            src="/brand/rosso-mark.png"
            alt=""
            width={20}
            height={20}
            className={styles.brandImage}
            priority
          />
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
