'use client'

import { createContext, useContext, useEffect, useState } from 'react'

/**
 * Mobil navigasyon modu — Date/Music (2026-07-18, Efendim revizyonu):
 * "Rosso iki farklı deneyim sunuyor: Date/Social ve Music. Mobilde 5 sabit
 * sekme yerine kullanıcının o anki amacına göre iki katman olsun."
 *
 * Yalnız MOBİL bottom-nav'ı etkiler (desktop sidebar zaten tüm sayfaları
 * gösteriyor, dokunulmadı). Tercih localStorage'da kalıcı — palette-provider
 * ile aynı desen (mount sonrası oku, SSR/hydration uyuşmazlığı olmasın).
 */
export type NavMode = 'date' | 'music'

const STORAGE_KEY = 'rosso-nav-mode'
const DEFAULT_MODE: NavMode = 'date'

interface NavModeContextValue {
  mode: NavMode
  setMode: (m: NavMode) => void
}

const NavModeContext = createContext<NavModeContextValue>({
  mode: DEFAULT_MODE,
  setMode: () => {},
})

export function NavModeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<NavMode>(DEFAULT_MODE)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored !== 'date' && stored !== 'music') return
    // requestAnimationFrame ile ertelenir (palette-provider.tsx ile aynı desen)
    // — effect içinde senkron setState kaskad render riskini önler.
    const id = requestAnimationFrame(() => setModeState(stored))
    return () => cancelAnimationFrame(id)
  }, [])

  function setMode(m: NavMode) {
    setModeState(m)
    localStorage.setItem(STORAGE_KEY, m)
  }

  return (
    <NavModeContext.Provider value={{ mode, setMode }}>
      {children}
    </NavModeContext.Provider>
  )
}

export function useNavMode() {
  return useContext(NavModeContext)
}
