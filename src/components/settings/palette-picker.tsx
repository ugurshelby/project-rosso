'use client'

import { usePalette, PALETTE_META, ALL_PALETTES, type Palette } from '@/components/theme/palette-provider'
import styles from './palette-picker.module.css'

const PALETTE_GRADIENT: Record<Palette, { from: string; mid: string; to: string }> = {
  /* v2 swatch üç katmanı birden anlatır: zemin (60) → butter metin (30) → amber vurgu (10) */
  'palette-v2':          { from: '#002B26', mid: '#ffefb3', to: '#FFB020' },
  'palette-v1':          { from: '#080808', mid: '#7a4f0a', to: '#F59E0B' },
  'palette-alternative': { from: '#050505', mid: '#4D4D4D', to: '#A3A3A3' },
  'palette-clay':        { from: '#110A07', mid: '#D2C0AF', to: '#D96B43' },
  'palette-latin':       { from: '#110A07', mid: '#D2C0AF', to: '#D96B43' },
}

/**
 * 4 eşit kart, tek satırda 4'lü simetrik grid (2026-07-17 — Donmuş Sis
 * kaldırıldıktan sonra eski "1 büyük featured + 4 küçük" asimetrik bento
 * artık uymuyordu; 4 palet dört eşit kart olarak gösteriliyor).
 */
export function PalettePicker() {
  const { palette, setPalette } = usePalette()
  // KATMAN 6: Object.keys(PALETTE_META) palette-latin'i de içeriyordu → "Roland &
  // Clay" iki kez, 4'lü grid bozuluyordu. ALL_PALETTES temiz 4'lük seçilebilir liste.
  const keys = ALL_PALETTES

  return (
    <div className={styles.grid}>
      {keys.map((key, idx) => {
        const meta = PALETTE_META[key]
        const grad = PALETTE_GRADIENT[key]
        const isActive = palette === key
        const isDefault = idx === 0
        const gradientCss = `linear-gradient(135deg, ${grad.from} 0%, ${grad.mid} 50%, ${grad.to} 100%)`

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            title={meta.label}
            className={[styles.card, isActive ? styles.cardActive : ''].join(' ')}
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
              {isDefault && (
                <span className={styles.labelTag}>Varsayılan</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
