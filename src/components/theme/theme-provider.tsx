'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'

/**
 * Tema sağlayıcı — sistem tercihi varsayılan, manuel override edilebilir.
 * `class` stratejisi: html'e `rosso-dark` / `rosso-light` eklenir (globals.css token'larını tetikler).
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      value={{ light: 'rosso-light', dark: 'rosso-dark' }}
    >
      {children}
    </NextThemesProvider>
  )
}
