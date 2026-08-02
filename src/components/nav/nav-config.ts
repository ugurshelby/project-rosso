import {
  Home,
  ListMusic,
  BarChart2,
  Settings,
  Sparkles,
  User,
  Compass,
  MessageCircle,
  History,
  Sparkle,
  Heart,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

// Desktop sidebar sırası: Ana Sayfa → Keşif → Mesajlar → Recap → Geçmiş → Taste → Playlists → Ayarlar
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/discover', label: 'Keşif', icon: Compass },
  { href: '/messages', label: 'Mesajlar', icon: MessageCircle },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/gecmis', label: 'Dinleme Geçmişi', icon: History },
  { href: '/mood', label: 'Anlar', icon: Sparkle },
  { href: '/taste', label: 'Zevkin', icon: Sparkles },
  { href: '/playlists', label: 'Çalma listeleri', icon: ListMusic },
  // A2/A4 (Faz 4) — kilitliyse nav'da GÖRÜNMEZ (ROUTE_CAPABILITY üzerinden).
  { href: '/kitapligim', label: 'Kitaplığım', icon: Heart },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
]

// ── Mobil bottom-nav — Date/Music Mode (2026-07-18, Efendim revizyonu) ──
// Rosso iki deneyim sunar: sosyal (Date) ve müzik (Music). Mobilde alan
// kısıtlı olduğu için ikisi aynı anda gösterilmez — kullanıcı mode switch
// ile geçiş yapar. Recap/Ana Sayfa/Profil HER İKİ modda da aynı konumda
// kalır (Efendim: "konumları değişmemeli").
export const MOBILE_NAV_ITEMS_DATE: NavItem[] = [
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/discover', label: 'Keşif', icon: Compass },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/messages', label: 'Mesajlar', icon: MessageCircle },
  { href: '/profile', label: 'Profil', icon: User },
]

export const MOBILE_NAV_ITEMS_MUSIC: NavItem[] = [
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/taste', label: 'Taste', icon: Sparkles },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/playlists', label: 'Playlist', icon: ListMusic },
  { href: '/profile', label: 'Profil', icon: User },
]

/** Geriye dönük varsayılan (Date Mode) — yeni kod useNavMode + doğru diziyi kullanmalı. */
export const MOBILE_NAV_ITEMS: NavItem[] = MOBILE_NAV_ITEMS_DATE
