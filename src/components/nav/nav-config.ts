import { Home, ListMusic, BarChart2, History, AudioWaveform } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * Rosso Çok Kullanıcılı Navigasyon Yapısı
 *
 * Sıra mobil uygulamayla uyumlu; Dashboard 3. sırada (başparmak).
 */

/**
 * Hiyerarşi (V2): Dashboard > Playlists / Taste > Recap / History.
 * Masaüstünde yukarıdan aşağı, mobilde ortadan kenara doğru azalır;
 * iki liste aynı seviye sırasını taşır. Journey menüde değil, Dashboard'dan açılır.
 */

/** Desktop sidebar sırası — yukarıdan aşağı. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/taste', label: 'Taste', icon: AudioWaveform },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/gecmis', label: 'History', icon: History },
]

/** Mobil alt bar — Home ortada, seviye kenara doğru düşer. */
export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/playlists', label: 'Playlists', icon: ListMusic },
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/taste', label: 'Taste', icon: AudioWaveform },
  { href: '/gecmis', label: 'History', icon: History },
]

export const ALWAYS_HIGHLIGHTED_HREF = '/dashboard'

