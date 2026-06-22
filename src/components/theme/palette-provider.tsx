'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

export type Palette = 'palette-v1' | 'palette-v2' | 'palette-v3'

const STORAGE_KEY = 'rosso-palette'
const DEFAULT_PALETTE: Palette = 'palette-v1'

interface PaletteContextValue {
  palette: Palette
  setPalette: (p: Palette) => void
}

const PaletteContext = createContext<PaletteContextValue>({
  palette: DEFAULT_PALETTE,
  setPalette: () => {},
})

export function PaletteProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPaletteState] = useState<Palette>(DEFAULT_PALETTE)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY) as Palette | null
    if (stored && ['palette-v1', 'palette-v2', 'palette-v3'].includes(stored)) {
      setPaletteState(stored)
      applyPalette(stored)
    } else {
      applyPalette(DEFAULT_PALETTE)
    }
    setMounted(true)
  }, [])

  function setPalette(p: Palette) {
    setPaletteState(p)
    localStorage.setItem(STORAGE_KEY, p)
    applyPalette(p)
  }

  if (!mounted) {
    return <>{children}</>
  }

  return (
    <PaletteContext.Provider value={{ palette, setPalette }}>
      {children}
    </PaletteContext.Provider>
  )
}

function applyPalette(palette: Palette) {
  const html = document.documentElement
  html.classList.remove('palette-v1', 'palette-v2', 'palette-v3')
  html.classList.add(palette)
}

export function usePalette() {
  return useContext(PaletteContext)
}

export const PALETTE_META: Record<Palette, { label: string; description: string; bg: string; accent: string; text: string }> = {
  'palette-v1': {
    label: 'Amber / Dark',
    description: 'OLED siyah zemin, amber vurgu. Orijinal Rosso.',
    bg: '#ECEAE3',
    accent: '#F59E0B',
    text: '#18160F',
  },
  'palette-v2': {
    label: 'Green Butter',
    description: 'Derin tereyağı sarısı zemin, koyu yeşil vurgu.',
    bg: '#ffefb3',
    accent: '#013e37',
    text: '#013e37',
  },
  'palette-v3': {
    label: 'Vanilla Cola',
    description: 'Kremsi beyaz zemin, kiraz kola kırmızısı vurgu.',
    bg: '#FAF6F0',
    accent: '#C41E3A',
    text: '#1C1917',
  },
}
