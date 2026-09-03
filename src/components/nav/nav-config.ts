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
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/journey', label: 'Journey', icon: Compass },
  { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/gecmis', label: 'Listening history', icon: History },
]

export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/journey', label: 'Journey', icon: Compass },
  { href: '/gecmis', label: 'History', icon: History },
]

export const ALWAYS_HIGHLIGHTED_HREF = '/dashboard'
