import { MarketingNav } from '@/components/marketing/marketing-nav'
import { MarketingFooter } from '@/components/marketing/marketing-footer'
import { CookiesBanner } from '@/components/marketing/cookies-banner'
import styles from './marketing.module.css'

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className={styles.page}>
      <div className={styles.navFade} aria-hidden />
      <MarketingNav />
      {children}
      <MarketingFooter />
      <CookiesBanner />
    </div>
  )
}
