'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

// Aktif palet seti — Efendim'in isteğiyle 5'e indirildi (Oturum 32).
// Sıra önemli: bu sırayla kartlarda gösterilir. İlk eleman default.
export type Palette =
  | 'palette-v2'           // Green Butter (default)
  | 'palette-v1'           // Amber Dark
  | 'palette-alternative'  // Monochrome
  | 'palette-latin'        // Sweet Cream
  | 'palette-metal'        // Frozen Mist

const ALL_PALETTES: Palette[] = [
  'palette-v2',
  'palette-v1',
  'palette-alternative',
  'palette-latin',
  'palette-metal',
]

const STORAGE_KEY = 'rosso-palette'
const DEFAULT_PALETTE: Palette = 'palette-v2'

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
    const active = stored && (ALL_PALETTES as string[]).includes(stored) ? stored : DEFAULT_PALETTE
    applyPalette(active)
    const id = requestAnimationFrame(() => {
      setPaletteState(active)
      setMounted(true)
    })
    return () => cancelAnimationFrame(id)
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
  html.classList.remove(...ALL_PALETTES)
  html.classList.add(palette)
}

export function usePalette() {
  return useContext(PaletteContext)
}

// Etiketler "sadece alt isim" — tür adları (Latin/Metal/Alternative) kaldırıldı.
export const PALETTE_META: Record<Palette, { label: string; description: string; bg: string; accent: string; text: string }> = {
  'palette-v2': {
    label: 'Yeşil Tereyağı',
    description: 'Koyu yeşil zemin, tereyağı sarısı vurgu. Rosso\'nun yeni imzası.',
    bg: '#013e37',
    accent: '#ffefb3',
    text: '#ffefb3',
  },
  'palette-v1': {
    label: 'Kehribar Koyu',
    description: 'OLED siyah zemin, amber vurgu. Rosso\'nun orijinal kimliği.',
    bg: '#0A0A0A',
    accent: '#F59E0B',
    text: '#FAFAF8',
  },
  'palette-alternative': {
    label: 'Monokrom',
    description: 'Saf siyahtan gri\'ye. Minimal, keskin.',
    bg: '#000000',
    accent: '#808080',
    text: '#FFFFFF',
  },
  'palette-latin': {
    label: 'Tatlı Krem',
    description: 'Kirazdan vanilya krem\'e. Sıcak ritim.',
    bg: '#D2143A',
    accent: '#F3E5AB',
    text: '#F3E5AB',
  },
  'palette-metal': {
    label: 'Donmuş Sis',
    description: 'Buz mavisi\'nden bembeyaza. Krom-gümüş sertliği.',
    bg: '#1a2a35',
    accent: '#FFFFFF',
    text: '#FFFFFF',
  },
}
