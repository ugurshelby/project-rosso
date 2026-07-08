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
  { href: '/taste', label: 'Taste', icon: Sparkles },
  { href: '/playlists', label: "Playlist'ler", icon: ListMusic },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
]

// Mobile bottom nav sırası: Keşif → Mesajlar → Ana Sayfa (ortada) → Recap → Profil
// (Taste/Playlist'ler mobilde Ana Sayfa ve Profil üzerinden erişilir; 5 simetrik ikon.)
export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/discover', label: 'Keşif', icon: Compass },
  { href: '/messages', label: 'Mesajlar', icon: MessageCircle },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/profile', label: 'Profil', icon: User },
]
