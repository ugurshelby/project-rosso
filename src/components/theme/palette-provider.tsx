'use client'

import React, { createContext, useContext, useEffect, useState } from 'react'

// Aktif palet seti — Efendim'in isteğiyle 4'e indirildi (2026-07-17,
// Donmuş Sis/palette-metal kaldırıldı — style-picker karşılaştırma turu sonrası).
// Sweet Cream → Roland & Clay ile değiştirildi (2026-07-23).
// NOT: Marketing/landing/auth katmanı bu seçimden BAĞIMSIZ — marketing-theme.css.
// Sıra önemli: bu sırayla kartlarda gösterilir. İlk eleman default.
export type Palette =
  | 'palette-v2'           // Green Butter (default)
  | 'palette-v1'           // Amber Dark
  | 'palette-alternative'  // Monochrome
  | 'palette-clay'         // Roland & Clay (eski: palette-latin / Sweet Cream)
  | 'palette-latin'        // (geriye dönük uyumluluk için)

// KATMAN 6 (2026-07-25): SEÇİLEBİLİR paletler — palette-latin BİLİNÇLİ dışarıda
// (yalnız geriye-dönük storage değeri için var, picker'da göründüğünde "Roland &
// Clay" iki kez çıkıp 4'lü grid'i bozuyordu). Picker bunu kullanır, PALETTE_META
// keys'ini DEĞİL.
export const ALL_PALETTES: Palette[] = [
  'palette-v2',
  'palette-v1',
  'palette-alternative',
  'palette-clay',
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
    let active: Palette = DEFAULT_PALETTE
    if (stored) {
      if ((ALL_PALETTES as string[]).includes(stored)) {
        active = stored
      } else if (stored === 'palette-latin') {
        // Eski palette-latin'i yeni palette-clay'e yükselt
        active = 'palette-clay'
      }
    }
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
  html.classList.remove(...ALL_PALETTES, 'palette-latin')
  html.classList.add(palette)
}

export function usePalette() {
  return useContext(PaletteContext)
}

// Etiketler "sadece alt isim" — tür adları (Latin/Metal/Alternative) kaldırıldı.
export const PALETTE_META: Record<Palette, { label: string; description: string; bg: string; accent: string; text: string }> = {
  'palette-v2': {
    label: 'Yeşil Tereyağı',
    description: 'Derin zümrüt zemin, tereyağı metin, sıcak amber vurgu. Rosso\'nun yeni imzası.',
    bg: '#002B26',
    accent: '#FFB020',
    text: '#ffefb3',
  },
  'palette-v1': {
    label: 'Kehribar Koyu',
    description: 'OLED siyah zemin, amber vurgu. Rosso\'nun orijinal kimliği.',
    bg: '#080808',
    accent: '#F59E0B',
    text: '#FAFAF8',
  },
  'palette-alternative': {
    label: 'Monokrom',
    description: 'Saf siyahtan gri\'ye. Minimal, keskin.',
    bg: '#050505',
    accent: '#A3A3A3',
    text: '#FFFFFF',
  },
  'palette-clay': {
    label: 'Roland & Clay',
    description: 'Editoryal toprak & fildişi. French Open estetiği.',
    bg: '#110A07',
    accent: '#D96B43',
    text: '#F6EFE3',
  },
  'palette-latin': {
    label: 'Roland & Clay',
    description: 'Editoryal toprak & fildişi. French Open estetiği.',
    bg: '#110A07',
    accent: '#D96B43',
    text: '#F6EFE3',
  },
}
