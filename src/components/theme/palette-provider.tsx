'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

export type Palette =
  | 'palette-v1'       // Rosso Amber Dark (default)
  | 'palette-v2'       // Rosso Green Butter
  | 'palette-jazz'
  | 'palette-blues'
  | 'palette-metal'
  | 'palette-folk'
  | 'palette-alternative'
  | 'palette-classical'
  | 'palette-pop'
  | 'palette-latin'
  | 'palette-hip-hop'
  | 'palette-electronic'
  | 'palette-rnb'
  | 'palette-arabesque'
  | 'palette-country'

const ALL_PALETTES: Palette[] = [
  'palette-v1',
  'palette-v2',
  'palette-jazz',
  'palette-blues',
  'palette-metal',
  'palette-folk',
  'palette-alternative',
  'palette-classical',
  'palette-pop',
  'palette-latin',
  'palette-hip-hop',
  'palette-electronic',
  'palette-rnb',
  'palette-arabesque',
  'palette-country',
]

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

export const PALETTE_META: Record<Palette, { label: string; description: string; bg: string; accent: string; text: string }> = {
  'palette-v1': {
    label: 'Rosso Amber Dark',
    description: 'OLED siyah zemin, amber vurgu. Rosso\'nun orijinal kimliği.',
    bg: '#0A0A0A',
    accent: '#F59E0B',
    text: '#FAFAF8',
  },
  'palette-v2': {
    label: 'Rosso Green Butter',
    description: 'Koyu yeşil zemin, tereyağı sarısı vurgu.',
    bg: '#013e37',
    accent: '#ffefb3',
    text: '#ffefb3',
  },
  'palette-jazz': {
    label: 'Jazz — Deep Ocean',
    description: 'Navy mavisi\'nden kumtaşı bej\'e. Klasik caz tonu.',
    bg: '#000080',
    accent: '#D1B28F',
    text: '#D1B28F',
  },
  'palette-blues': {
    label: 'Blues — Crimson Eclipse',
    description: 'Bordo\'dan saf siyaha. Derin, sessiz.',
    bg: '#800000',
    accent: '#D1B28F',
    text: '#D1B28F',
  },
  'palette-metal': {
    label: 'Metal — Frozen Mist',
    description: 'Buz mavisi\'nden bembeyaza. Krom-gümüş sertliği.',
    bg: '#1a2a35',
    accent: '#FFFFFF',
    text: '#FFFFFF',
  },
  'palette-folk': {
    label: 'Folk — Earth & Stone',
    description: 'Kahverengiden kumtaşı bej\'e. Toprak koku.',
    bg: '#A52A2A',
    accent: '#D1B28F',
    text: '#D1B28F',
  },
  'palette-alternative': {
    label: 'Alternative — Monochrome',
    description: 'Saf siyahtan gri\'ye. Minimal, keskin.',
    bg: '#000000',
    accent: '#808080',
    text: '#FFFFFF',
  },
  'palette-classical': {
    label: 'Classical — Espresso',
    description: 'Beyazdan kestane kırmızısına. Akademik zarafet.',
    bg: '#FFFFFF',
    accent: '#A52A2A',
    text: '#1a0a0a',
  },
  'palette-pop': {
    label: 'Pop — Desert Rose',
    description: 'Pembeden kumtaşı bej\'e. Sıcak ve enerjik.',
    bg: '#2a0a14',
    accent: '#FFC0CB',
    text: '#FFC0CB',
  },
  'palette-latin': {
    label: 'Latin — Sweet Cream',
    description: 'Kirazdan vanilya krem\'e. Sıcak ritim.',
    bg: '#D2143A',
    accent: '#F3E5AB',
    text: '#F3E5AB',
  },
  'palette-hip-hop': {
    label: 'Hip-Hop — Midnight Static',
    description: 'Zifiri siyahtan elektrik indigoya. Gece enerjisi.',
    bg: '#0A0A0A',
    accent: '#8888B8',
    text: '#8888B8',
  },
  'palette-electronic': {
    label: 'Electronic — Neon Circuit',
    description: 'Derin lacivertten elektrik maviye. Dijital neon.',
    bg: '#000814',
    accent: '#00CCFF',
    text: '#00CCFF',
  },
  'palette-rnb': {
    label: 'R&B — Velvet Dusk',
    description: 'Derin mor\'dan dusty rose\'a. Kadife akşam.',
    bg: '#1A0022',
    accent: '#EAD2D2',
    text: '#EAD2D2',
  },
  'palette-arabesque': {
    label: 'Arabesque — Anatolian Dusk',
    description: 'Derin zümrütten sıcak safrana. Anadolu günbatımı.',
    bg: '#00111A',
    accent: '#FFAA00',
    text: '#FFAA00',
  },
  'palette-country': {
    label: 'Country — Eclipse Glow',
    description: 'Kömür gri\'den amber altına. Gün batımı alacakaranlık.',
    bg: '#333333',
    accent: '#FFBF00',
    text: '#FFFFFF',
  },
}
