import { Compass, Home, ListMusic, BarChart2, History } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * Kişisel Rosso — sosyal yok, imza ürün Journey nav'da.
 *
 * Sıra mobil uygulamayla aynı; Dashboard 3. sırada (başparmak).
 */

/** Desktop sidebar sırası — Dashboard ilk ve vurgulu. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/journey', label: 'Yolculuk', icon: Compass },
  { href: '/playlists', label: 'Çalma listeleri', icon: ListMusic },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/gecmis', label: 'Dinleme Geçmişi', icon: History },
]

export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/playlists', label: 'Listeler', icon: ListMusic },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/journey', label: 'Yolculuk', icon: Compass },
  { href: '/gecmis', label: 'Geçmiş', icon: History },
]

export const ALWAYS_HIGHLIGHTED_HREF = '/dashboard'
