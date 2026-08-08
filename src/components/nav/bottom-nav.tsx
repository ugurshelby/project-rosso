'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'
import { ALWAYS_HIGHLIGHTED_HREF, MOBILE_NAV_ITEMS } from './nav-config'
import styles from './nav.module.css'

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`)
}

/**
 * Mobil alt gezinme — **STATİK 5 madde** (Efendim kararı, 2026-08-07).
 *
 * Date/Music toggle KALDIRILDI: `/discover` + `/messages` → `/social`
 * birleşmesi yer açtı. İki mod aynı konumda farklı sayfa demekti —
 * Jakob's Law ve Consistency Principle'ı birden deliyordu.
 *
 * Sıra mobil uygulamayla birebir aynı; Dashboard **3. sırada** (başparmağın
 * en rahat noktası) ve her zaman vurgulu.
 */
export function BottomNav({
  unreadCount = 0,
  lockedHrefs = [],
}: {
  /** Sosyal etkileşim sayacı: okunmamış mesaj + bekleyen istekler. */
  unreadCount?: number
  /** P0.3 faz kilidi — kullanıcının fazında açık olmayan rotalar (sunucuda hesaplanır). */
  lockedHrefs?: string[]
}) {
  const pathname = usePathname()
  // Kilitli maddeler çıkarılır. Alt menü esnek (space-between) — 5'ten az madde
  // kalması düzeni bozmaz; boş slot yerine kalanlar yayılır.
  const items = MOBILE_NAV_ITEMS.filter((item) => !lockedHrefs.includes(item.href))

  return (
    <nav className={styles.bottomNav} aria-label="Ana menü (mobil)">
      {items.map(({ href, label, icon: Icon }) => {
        const active = isActive(pathname, href)
        // Rozet artık `/social`'da: yalnız mesaj değil, her türlü sosyal
        // etkileşimi (istek + mesaj) gösteriyor — Efendim'in kararı.
        const showBadge = href === '/social' && unreadCount > 0
        const highlighted = href === ALWAYS_HIGHLIGHTED_HREF

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              styles.bottomItem,
              active && styles.bottomItemActive,
              // Dashboard aktif olmasa bile bir tık öne çıkar (accent DEĞİL —
              // accent yalnız bulunulan sayfaya ait, yoksa iki yerde birden
              // "buradasın" denmiş olurdu).
              highlighted && !active && styles.bottomItemHighlighted,
            )}
            aria-current={active ? 'page' : undefined}
          >
            <span className={styles.navIconWrap}>
              <Icon size={20} aria-hidden />
              {showBadge && (
                <span className={styles.navBadge} aria-hidden>
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </span>
            {label}
            {showBadge && <span className="sr-only">{unreadCount} yeni sosyal etkileşim</span>}
          </Link>
        )
      })}
    </nav>
  )
}
