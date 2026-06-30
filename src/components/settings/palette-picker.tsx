'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'
import styles from './palette-picker.module.css'

const PALETTE_GRADIENT: Record<Palette, { from: string; mid: string; to: string }> = {
  'palette-v2':          { from: '#013e37', mid: '#1a6b5c', to: '#ffefb3' },
  'palette-v1':          { from: '#0A0A0A', mid: '#7a4f0a', to: '#F59E0B' },
  'palette-alternative': { from: '#000000', mid: '#404040', to: '#808080' },
  'palette-latin':       { from: '#D2143A', mid: '#c07030', to: '#F3E5AB' },
  'palette-metal':       { from: '#1a2a35', mid: '#6b8fa0', to: '#FFFFFF' },
}

export function PalettePicker() {
  const { palette, setPalette } = usePalette()
  const keys = Object.keys(PALETTE_META) as Palette[]

  return (
    <div className={styles.grid}>
      {keys.map((key, idx) => {
        const meta = PALETTE_META[key]
        const grad = PALETTE_GRADIENT[key]
        const isActive = palette === key
        // İlk kart (default Green Butter) mini-bento'da büyük öne çıkan slot.
        const isFeatured = idx === 0
        const gradientCss = `linear-gradient(135deg, ${grad.from} 0%, ${grad.mid} 50%, ${grad.to} 100%)`

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            title={meta.label}
            className={[
              styles.card,
              isFeatured ? styles.cardFeatured : '',
              isActive ? styles.cardActive : '',
            ].join(' ')}
          >
            {/* Animasyonlu gradyan swatch */}
            <span
              aria-hidden="true"
              className={styles.swatch}
              style={{ background: gradientCss }}
            >
              {isActive && (
                <span aria-hidden="true" className={styles.checkOverlay}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8.5l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
            </span>

            {/* Etiket — sadece alt isim */}
            <span className={styles.label}>
              <span className={styles.labelName}>{meta.label}</span>
              {isFeatured && (
                <span className={styles.labelTag}>Varsayılan</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
