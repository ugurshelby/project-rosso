'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'

// 10-basamaklı renk skalası — her palet için bg → accent arası interpolasyondan üretildi
const PALETTE_GRADIENT_COLORS: Record<Palette, string[]> = {
  'palette-v1': [
    '#0A0A0A', '#1a1206', '#2b1f0d', '#3d2e14', '#4e3d1b',
    '#6b5020', '#8a6826', '#a8802e', '#c99836', '#F59E0B',
  ],
  'palette-v2': [
    '#013e37', '#094840', '#115248', '#195d51', '#22685b',
    '#3a7d6e', '#569381', '#7daa97', '#b0cbbc', '#ffefb3',
  ],
  'palette-v3': [
    '#1A0008', '#2a0610', '#3b0c19', '#4d1222', '#5e192c',
    '#793050', '#954e74', '#b07499', '#cba4bf', '#FAF0E6',
  ],
}

export function PalettePicker() {
  const { palette, setPalette } = usePalette()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
      {(Object.keys(PALETTE_META) as Palette[]).map((key) => {
        const meta = PALETTE_META[key]
        const colors = PALETTE_GRADIENT_COLORS[key]
        const isActive = palette === key
        const labelColor = colors[colors.length - 1] // accent rengi, en parlak

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-sm)',
              border: `1.5px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
              background: isActive ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))' : 'var(--color-bg-elevated)',
              cursor: 'pointer',
              transition: 'border-color 150ms ease, background 150ms ease',
              textAlign: 'left',
            }}
          >
            {/* Genre adı — palette'in accent rengiyle */}
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--font-semibold)',
                fontFamily: 'var(--font-geist-mono)',
                letterSpacing: '0.08em',
                color: isActive ? 'var(--color-accent)' : labelColor,
                lineHeight: 1,
              }}
            >
              {meta.label}
            </span>

            {/* 10-renk yatay gradient çubuğu */}
            <span
              aria-hidden="true"
              style={{
                display: 'flex',
                height: '10px',
                borderRadius: '4px',
                overflow: 'hidden',
                gap: '1px',
              }}
            >
              {colors.map((color, i) => (
                <span
                  key={i}
                  style={{
                    flex: 1,
                    background: color,
                  }}
                />
              ))}
            </span>

            {/* Açıklama */}
            <span
              style={{
                fontSize: 'var(--text-xs)',
                color: 'var(--color-text-tertiary)',
                lineHeight: 1.4,
              }}
            >
              {meta.description}
            </span>
          </button>
        )
      })}
    </div>
  )
}
