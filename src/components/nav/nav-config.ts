import { Music, ListMusic, BarChart2, ArrowLeftRight, Settings } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * Ana navigasyon — tek kaynak (design.md §6).
 * Sidebar 5 item kuralı (design.md §1 bilişsel yük): bunlardan fazlası yok.
 * /taste ayrı sayfadır ama nav'ı şişirmemek için Recap içinden erişilir.
 */
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Music },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/playlists', label: 'Playlist’ler', icon: ListMusic },
  { href: '/migrate', label: 'Taşı', icon: ArrowLeftRight },
  { href: '/settings', label: 'Ayarlar', icon: Settings },
]
