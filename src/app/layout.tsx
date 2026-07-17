import type { Metadata } from 'next'
import {
  Geist,
  Geist_Mono,
  Bangers,
  Bebas_Neue,
  Montserrat,
  Archivo,
  Hanken_Grotesk,
  JetBrains_Mono,
  Instrument_Serif,
} from 'next/font/google'
import { Suspense } from 'react'
import { PaletteProvider } from '@/components/theme/palette-provider'
import { StyledRegistry } from '@/lib/styled-registry'
import { NavigationProgress } from '@/components/ui/navigation-progress'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

const bangers = Bangers({
  variable: '--font-bangers',
  weight: '400',
  subsets: ['latin'],
})

const bebasNeue = Bebas_Neue({
  variable: '--font-bebas-neue',
  weight: '400',
  subsets: ['latin'],
})

const montserrat = Montserrat({
  variable: '--font-montserrat',
  subsets: ['latin'],
})

// Profil sayfası (Faz 8 öncesi) — Living Avatar HeroCard tasarım üçlüsü.
// Geist kaldırılmaz; bunlar yalnızca yeni değişkenler olarak eklenir.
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

const jetBrainsMono = JetBrains_Mono({
  variable: '--font-jetbrains-mono',
  subsets: ['latin'],
})

// Anlatı serifi (2026-07-16 gece, G4) — recap & journey katmanının "anlatıcı
// sesi" + marketing'de tek vurgu kelimesi. Dashboard'a sızmaz (katman ayrışması).
const instrumentSerif = Instrument_Serif({
  variable: '--font-instrument-serif',
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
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
      className={`${geistSans.variable} ${geistMono.variable} ${bangers.variable} ${bebasNeue.variable} ${montserrat.variable} ${archivo.variable} ${hankenGrotesk.variable} ${jetBrainsMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <head>
        {/* Palet flash önleyici — hydration öncesi localStorage'dan okur */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var p=localStorage.getItem('rosso-palette');if(p&&['palette-v1','palette-v2','palette-v3'].includes(p)){document.documentElement.classList.add(p);}else{document.documentElement.classList.add('palette-v1');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
        {/* Gezinme çubuğu: useSearchParams gerektirdiği için Suspense şart */}
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        <StyledRegistry>
          <PaletteProvider>{children}</PaletteProvider>
        </StyledRegistry>
      </body>
    </html>
  )
}
