import {
  Home,
  ListMusic,
  BarChart2,
  Settings,
  Sparkles,
  User,
  Compass,
  MessageCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

// Desktop sidebar sırası: Ana Sayfa → Keşif → Mesajlar → Recap → Taste → Playlists → Ayarlar
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/discover', label: 'Keşif', icon: Compass },
  { href: '/messages', label: 'Mesajlar', icon: MessageCircle },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/taste', label: 'Zevkin', icon: Sparkles },
  { href: '/playlists', label: 'Çalma listeleri', icon: ListMusic },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
]

// Mobile bottom nav sırası (Efendim kararı): Recap → Keşif → Ana Sayfa (ortada)
// → Mesajlar → Profil. 5 simetrik ikon; Taste/Playlist'ler Ana Sayfa+Profil üzerinden.
export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/discover', label: 'Keşif', icon: Compass },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/messages', label: 'Mesajlar', icon: MessageCircle },
  { href: '/profile', label: 'Profil', icon: User },
]
