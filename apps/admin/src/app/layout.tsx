import type { Metadata } from 'next'
import './admin-theme.css'

export const metadata: Metadata = {
  title: 'Rosso Admin',
  description: 'Rosso — sistem yönetim paneli',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  )
}
