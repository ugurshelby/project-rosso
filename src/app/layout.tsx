import type { Metadata, Viewport } from 'next'
import {
  Geist,
  Geist_Mono,
  Archivo_Black,
  Bebas_Neue,
  Barlow_Semi_Condensed,
  Bodoni_Moda,
} from 'next/font/google'
import { Suspense } from 'react'
import { Analytics } from '@vercel/analytics/next'
import { NavigationProgress } from '@/components/ui/navigation-progress'
import { ScrollToTop } from '@/components/ui/scroll-to-top'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

// ─── Tipografi sistemi (2026-07-18, Efendim'in kararı) ───
// Otorite doküman: docs/design/typography/typography.md
// İki karakter ayrışır, tek marka hissi korunur:
//   Geist (UI) · Geist Mono (teknik) · Bebas Neue (müzik analitik display)
//   Barlow Semi Condensed (sosyal + Journey kalın sans)
//   Archivo Black (Story Recap + marketing display)
//   Bodoni Moda Italic (YALNIZ Journey serif'i)
// Kaldırılanlar: Archivo (5 ağırlık → tek kesim Black yeter), Hanken Grotesk
// (src'de sıfır kullanım), Fraunces (rolü Bodoni Moda + Bebas'a devredildi).

// Story Recap + marketing/blog display sesi. Tek kesim (≈900); CSS'te
// font-weight 400 ile çağrılır — globals.css'teki font-synthesis-weight
// guard'ı sahte kalınlaştırmayı engeller.
const archivoBlack = Archivo_Black({
  variable: '--font-display',
  weight: '400',
  subsets: ['latin', 'latin-ext'],
  // PERF-2 (2026-07-24): Story Recap + marketing display'i — dashboard katmanı
  // ilk yükünde KULLANILMIYOR (grep: 0 dosya). preload kapalı → CSS değişkeni
  // çalışır ama font ancak recap/blog render edince iner, dashboard'ı tıkamaz.
  preload: false,
})

// Müzik analitik display'i — dashboard/recap-liste/taste büyük sayısal
// başlıklar. Tek kesim, condensed, doğal uppercase; "veri yoğun müzik
// platformu" imzası. Sosyal/anlatı yüzeylerine SIZMAZ.
const bebasNeue = Bebas_Neue({
  variable: '--font-analytics',
  weight: '400',
  subsets: ['latin', 'latin-ext'],
  // M2 (2026-08-09, ÖLÇÜLDÜ): landing'de `--font-analytics` kullanımı **0**
  // (`marketing.module.css` 0 · `marketing-theme.css` 0 · `auth.module.css` 0
  // · `marketing-surfaces.css` 0). Yalnız dashboard/taste kullanıyor.
  //
  // Ama preload AÇIKTI ve landing'in kritik yolunu tıkıyordu: canlı ölçümde
  // TTFB **215 ms**, FCP **3.372 ms** — aradaki 3 saniyeyi 8 font dosyası
  // yiyordu. Öncelik tersine dönmüştü: kullanılmayan `analytics` preload
  // edilirken, landing'de 14 kez geçen `--font-display` (`archivoBlack`)
  // `preload: false` idi.
  //
  // Diğer üçüyle aynı gerekçe (PERF-2 · B2.1): CSS değişkeni çalışır,
  // font ancak dashboard render edince iner.
  preload: false,
})

// Sosyal katman (keşfet, mesajlar, profil, topluluk) + ağırlık 900 kesimi
// Journey'nin kalın sans'ı (Bodoni Italic ile "Recoleta + Berthold" kontrastı).
const barlowSemiCondensed = Barlow_Semi_Condensed({
  variable: '--font-social',
  weight: ['400', '500', '600', '700', '900'],
  subsets: ['latin', 'latin-ext'],
  // PERF-2: Sosyal + Journey kalın sansı — dashboard/playlists ilk yükünde
  // kullanılmıyor (grep: 0), taste'te 1 dosya (rozet). 5 ağırlık = ~5 woff2;
  // preload kapalı → sosyal/journey/taste render edince iner, dashboard tıkanmaz.
  preload: false,
})

// Journey serif'i — İNCE SERİF + KALIN SANS kontrastının serif yarısı.
// Yalnız italic yüklenir, yalnız Journey ekranlarında kullanılır; başka
// hiçbir yüzeye sızmaz (typography.md "Kullanılmayacak" bölümü).
const bodoniModa = Bodoni_Moda({
  variable: '--font-journey-serif',
  style: 'italic',
  subsets: ['latin', 'latin-ext'],
  // Yalnız Journey yüzeyinde — dashboard ilk yüklemesinde preload edilmesin
  // (LCP bütçesi, B2.1 disiplini korunur).
  preload: false,
})

export const metadata: Metadata = {
  title: 'Rosso',
  description:
    'Spotify, YouTube Music ve Apple Music arası müzik kütüphaneni taşı; dinleme istatistiklerini ve kişisel recap\'ini gör.',
}

/**
 * `interactive-widget: resizes-content` — Android Chrome'da klavye açılınca
 * layout viewport'u küçültür (varsayılan `resizes-visual` küçültmez, sonuç:
 * sabit yükseklikli sohbet ekranı klavyenin altında kalır). iOS Safari bunu
 * yok sayar; orada `useKeyboardViewport` (`visualViewport`) devrede.
 */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  interactiveWidget: 'resizes-content',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="tr"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${archivoBlack.variable} ${bebasNeue.variable} ${barlowSemiCondensed.variable} ${bodoniModa.variable} h-full antialiased`}
    >
      <head>
        {/* PERF-1 (2026-07-24): Dış görsel kaynaklarına preconnect — DNS+TLS
            el sıkışmasını erkene çeker (görseller sonra gelse de bağlantı hazır).
            Supabase Storage = kendi kapak/avatar kopyalarımız (kritik, preconnect).
            Spotify CDN = playlist kapakları (2 varyant, dns-prefetch yeterli). */}
        {process.env.NEXT_PUBLIC_SUPABASE_URL && (
          <link
            rel="preconnect"
            href={new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).origin}
            crossOrigin="anonymous"
          />
        )}
        <link rel="dns-prefetch" href="https://image-cdn-fa.spotifycdn.com" />
        <link rel="dns-prefetch" href="https://image-cdn-ak.spotifycdn.com" />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Gezinme çubuğu: useSearchParams gerektirdiği için Suspense şart */}
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <Suspense fallback={null}>
          <ScrollToTop />
        </Suspense>
        {/* B2.7 (2026-07-19): StyledRegistry kaldırıldı — kullanılan tek styled
            bileşen (WaveInput) CSS module'e taşındı.
            2026-08-10: styled-components paketi de projeden silindi (ölü 20
            bileşenle birlikte); artık ne render yolunda ne bağımlılıkta. */}
        {children}
        <Analytics />
      </body>
    </html>
  )
}
