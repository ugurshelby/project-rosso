import { Home, ListMusic, BarChart2, Settings, Sparkles } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

// Desktop sidebar sırası: Ana Sayfa → Recap → Taste → Playlists → Ayarlar
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/taste', label: 'Taste', icon: Sparkles },
  { href: '/playlists', label: "Playlist'ler", icon: ListMusic },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
]

// Mobile bottom nav sırası: Recap → Taste → Ana Sayfa (ortada) → Playlists → Profile
export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/taste', label: 'Taste', icon: Sparkles },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/playlists', label: "Playlist'ler", icon: ListMusic },
  { href: '/profile', label: 'Profil', icon: Home }, // icon profile bileşeninde override edilir
]
