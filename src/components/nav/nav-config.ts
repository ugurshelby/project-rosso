import {
  Home,
  ListMusic,
  BarChart2,
  History,
  MessageCircle,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

/**
 * ## Navigasyon — V3 (Efendim kararı, 2026-08-07)
 *
 * Web ve mobil **aynı beş maddeyi** taşır. Efendim:
 * *"Bizim kesinlikle navbarda yer etmesi gereken sayfalarımız: dashboard,
 * discover, messages, recap, playlists, gecmis"* — Keşif ve Mesajlar
 * `/social` altında birleşince altı madde **beşe** indi ve
 * **Date/Music toggle'a gerek kalmadı**.
 *
 * ### Neden toggle kalktı
 * İki mod, aynı konumda farklı sayfa demekti: Jakob's Law (tanıdık kalıp)
 * ve Consistency Principle'ı birden deliyordu. Kullanıcı 2. sekmeye
 * dokunduğunda ne açılacağını moda bakmadan bilemiyordu.
 *
 * ### Navbar'da OLMAYANLAR ve nedenleri
 * | Sayfa | Nerede |
 * |---|---|
 * | `/taste` | Dashboard'da CTA kartı (S1 kararı) |
 * | `/journey` | Recap'te **en üstte hero** — Efendim: *"journey bizim imzamız"* |
 * | `/playlists/mood` | Playlists hero'sunda **Mood** kartı |
 * | `/playlists/create` | Playlists hero'sunda **Create** kartı |
 * | `/playlists/liked` | Playlists hero'sunda **Liked** kartı |
 * | `/data` | Ayarlar → "Veri & Bağlantılar" kartı |
 * | `/settings` | Üst şeritteki ⚙ ikonu |
 * | `/profile` | Sidebar footer (web) · üst şerit avatar (mobil) |
 */

/** Desktop sidebar sırası — Dashboard ilk ve vurgulu. */
export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/social', label: 'Sosyal', icon: MessageCircle },
  { href: '/playlists', label: 'Çalma listeleri', icon: ListMusic },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/gecmis', label: 'Dinleme Geçmişi', icon: History },
]

/**
 * Mobil bottom-nav — **STATİK**, mod anahtarı YOK.
 *
 * Sıra mobil uygulamayla birebir aynı (`apps/mobile/.../RootNavigator.tsx`):
 * Dashboard **3. sırada** — başparmağın en rahat ulaştığı nokta ve görsel
 * merkez.
 */
export const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: '/playlists', label: 'Listeler', icon: ListMusic },
  { href: '/recap', label: 'Recap', icon: BarChart2 },
  { href: '/dashboard', label: 'Ana Sayfa', icon: Home },
  { href: '/social', label: 'Sosyal', icon: MessageCircle },
  { href: '/gecmis', label: 'Geçmiş', icon: History },
]

/** Dashboard her iki gezinmede de vurgulu — Efendim'in açık kararı. */
export const ALWAYS_HIGHLIGHTED_HREF = '/dashboard'
