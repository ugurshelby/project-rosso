import type { Metadata } from 'next'
import {
  Geist,
  Geist_Mono,
  Archivo_Black,
  Bebas_Neue,
  Barlow_Semi_Condensed,
  Bodoni_Moda,
} from 'next/font/google'
import { Suspense } from 'react'
import { PaletteProvider } from '@/components/theme/palette-provider'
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

        {/* Palet flash önleyici — hydration öncesi localStorage'dan okur.
            Liste palette-provider.tsx'teki ALL_PALETTES ile senkron tutulmalı
            (2026-07-17: eski liste 'palette-metal'i biliyordu, alternative/latin'i
            bilmiyordu — kod ile senkron değildi, düzeltildi). */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('rosso-palette');if(p&&['palette-v1','palette-v2','palette-alternative','palette-latin'].includes(p)){document.documentElement.classList.add(p);}else{document.documentElement.classList.add('palette-v2');}}catch(e){}})();`,
          }}
        />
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
            bileşen (WaveInput) CSS module'e taşındı, styled-components artık
            hiçbir render yolunda yok; SSR registry maliyeti + paylaşımlı
            bundle'daki styled-components yükü kalktı. */}
        <PaletteProvider>{children}</PaletteProvider>
      </body>
    </html>
  )
}
