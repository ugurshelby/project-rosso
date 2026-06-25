import { Music, ListMusic, BarChart2, ArrowLeftRight, Settings, Sparkles, Database } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Music },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/taste', label: 'Taste', icon: Sparkles },
  { href: '/playlists', label: 'Playlist’ler', icon: ListMusic },
  { href: '/migrate', label: 'Taşı', icon: ArrowLeftRight },
  { href: '/data', label: 'Veri', icon: Database },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
]
