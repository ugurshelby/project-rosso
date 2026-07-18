import type { Metadata } from 'next'
import {
  Geist,
  Geist_Mono,
  Archivo,
  Hanken_Grotesk,
  Fraunces,
} from 'next/font/google'
import { Suspense } from 'react'
import { PaletteProvider } from '@/components/theme/palette-provider'
import { StyledRegistry } from '@/lib/styled-registry'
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

// Font bütçesi (2026-07-18 gece oturumu, Fable görev dosyası B2.1): 9 aile → 5.
// Kaldırılanlar ölçümle seçildi — Montserrat: src'de SIFIR kullanım;
// Bangers/Bebas Neue: yalnız hiçbir yerden import edilmeyen iki ölü galeri
// bileşeni (design/colour-picker, design/profile-avatar); JetBrains Mono:
// tek satır (GenreSpectrum) → zaten yüklü Geist Mono'ya taşındı.
const archivo = Archivo({
  variable: '--font-display',
  weight: ['500', '600', '700', '800', '900'],
  subsets: ['latin'],
})

const hankenGrotesk = Hanken_Grotesk({
  variable: '--font-body',
  weight: ['400', '500', '600', '700'],
  subsets: ['latin'],
})

// Anlatı serifi (2026-07-17 revizyon — Efendim: Instrument Serif çok ince/narin
// kaldı, "daha bold karakteristik sinematik" istendi). Fraunces: değişken
// optical-size + ağırlık, yüksek kontrastlı editorial serif — cinematic-fonts-
// reference.md'deki "Romens Dawn Italic" ruhunun Google Fonts karşılığı.
// recap & journey katmanının "anlatıcı sesi" + marketing'de tek vurgu kelimesi.
// Dashboard'a sızmaz (katman ayrışması).
const fraunces = Fraunces({
  variable: '--font-fraunces',
  weight: ['500', '600', '700', '900'],
  style: ['normal', 'italic'],
  subsets: ['latin'],
  // Yalnız recap/journey anlatı yüzeyinde kullanılır — dashboard sayfalarının
  // ilk yüklemesinde preload edilmesin (LCP bütçesi, B2.1).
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
      className={`${geistSans.variable} ${geistMono.variable} ${archivo.variable} ${hankenGrotesk.variable} ${fraunces.variable} h-full antialiased`}
    >
      <head>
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
        <StyledRegistry>
          <PaletteProvider>{children}</PaletteProvider>
        </StyledRegistry>
      </body>
    </html>
  )
}
