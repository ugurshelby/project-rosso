import { Home, ListMusic, Layers, Clock, AudioWaveform } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/** `nav.<labelKey>` sözlük anahtarına karşılık gelir (bkz. lib/i18n/messages/{en,tr}/nav.ts). */
export type NavLabelKey = 'home' | 'playlists' | 'taste' | 'recap' | 'history'

export interface NavItem {
  href: string
  labelKey: NavLabelKey
  icon: LucideIcon
}

/**
 * Rosso Navigasyon Yapısı
 *
 * Hiyerarşi: Dashboard > Playlists / Taste > Recap / History.
 * Masaüstünde yukarıdan aşağı (hover ile genişleyen yan menü),
 * mobilde ortadan kenara doğru azalan alt gezinme çubuğu.
 */

/** Desktop sidebar sırası — yukarıdan aşağı. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', labelKey: 'home', icon: Home },
  { href: '/playlists', labelKey: 'playlists', icon: ListMusic },
  { href: '/taste', labelKey: 'taste', icon: AudioWaveform },
  { href: '/recap', labelKey: 'recap', icon: Layers },
  { href: '/gecmis', labelKey: 'history', icon: Clock },
]

/** Mobil alt bar — Home ortada, seviye kenara doğru düşer. */
export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/recap', labelKey: 'recap', icon: Layers },
  { href: '/playlists', labelKey: 'playlists', icon: ListMusic },
  { href: '/dashboard', labelKey: 'home', icon: Home },
  { href: '/taste', labelKey: 'taste', icon: AudioWaveform },
  { href: '/gecmis', labelKey: 'history', icon: Clock },
]

export const ALWAYS_HIGHLIGHTED_HREF = '/dashboard'

/** Journey ve Recap story-deck — içerik tam yükseklik. `/recap` liste sayfası dahil değil. */
export function isImmersiveRoute(pathname: string): boolean {
  if (pathname === '/journey') return true
  return pathname.startsWith('/recap/') && pathname.length > '/recap/'.length
}

