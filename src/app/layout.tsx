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
} from 'next/font/google'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { StyledRegistry } from '@/lib/styled-registry'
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
      className={`${geistSans.variable} ${geistMono.variable} ${bangers.variable} ${bebasNeue.variable} ${montserrat.variable} ${archivo.variable} ${hankenGrotesk.variable} ${jetBrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StyledRegistry>
          <ThemeProvider>{children}</ThemeProvider>
        </StyledRegistry>
      </body>
    </html>
  )
}
