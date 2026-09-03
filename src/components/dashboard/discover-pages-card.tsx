import Link from 'next/link'
import { Clock, Sparkles, ArrowRight } from 'lucide-react'
import styles from '@/app/(dashboard)/dashboard/dashboard.module.css'

/**
 * Dinleme Geçmişi + Anlar yönlendirme kartı (Efendim 2026-07-27).
 *
 * NEDEN: eski "Dinleme Kronotipin" kartı, yanındaki "Dinleme Dağılımı" bar
 * chart'ıyla AYNI hourlyPattern verisini + zirve saati gösteriyordu → çakışma,
 * ölü tekrar (Efendim: "orada anlamsız"). Yerine iki yeni sayfaya (/gecmis,
 * /mood) götüren keşif kartı: veri tekrarı yok, iki yüzeyi keşfedilebilir yapar.
 *
 * Dashboard katmanı (dashboard-design.md): token'lar, 8pt, kart-based dil,
 * ≥44px dokunma hedefi (satır min-height), hover transform-only.
 */

const LINKS = [
  {
    href: '/gecmis',
    Icon: Clock,
    title: 'Listening history',
    desc: 'En çok şarkı, sanatçı ve albümlerin — dönem dönem.',
  },
  {
    href: '/mood',
    Icon: Sparkles,
    title: 'Anlar',
    desc: 'Gecenin üçü, gündüz yakıtı… anlarına göre listeler.',
  },
] as const

export function DiscoverPagesCard() {
  return (
    <div className={styles.discoverNav}>
      {LINKS.map(({ href, Icon, title, desc }) => (
        <Link key={href} href={href} className={styles.discoverNavItem}>
          <span className={styles.discoverNavIcon} aria-hidden>
            <Icon size={20} strokeWidth={1.75} />
          </span>
          <span className={styles.discoverNavText}>
            <span className={styles.discoverNavTitle}>{title}</span>
            <span className={styles.discoverNavDesc}>{desc}</span>
          </span>
          <ArrowRight size={16} strokeWidth={2} className={styles.discoverNavArrow} aria-hidden />
        </Link>
      ))}
    </div>
  )
}
