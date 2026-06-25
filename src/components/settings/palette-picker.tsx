'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'

// colour-palettes.md'deki 10 adımlı gradyanlardan ilk (bg) ve son (accent) renk alınarak
// tek pürüzsüz linear-gradient CSS string üretiliyor
const PALETTE_GRADIENT: Record<Palette, { from: string; to: string }> = {
  'palette-v1':          { from: '#0A0A0A', to: '#F59E0B' },
  'palette-v2':          { from: '#013e37', to: '#ffefb3' },
  'palette-jazz':        { from: '#000080', to: '#D1B28F' },
  'palette-blues':       { from: '#800000', to: '#1a0000' },
  'palette-metal':       { from: '#1a2a35', to: '#FFFFFF' },
  'palette-folk':        { from: '#A52A2A', to: '#D1B28F' },
  'palette-alternative': { from: '#000000', to: '#808080' },
  'palette-classical':   { from: '#FFFFFF', to: '#A52A2A' },
  'palette-pop':         { from: '#FFC0CB', to: '#2a0a14' },
  'palette-latin':       { from: '#D2143A', to: '#F3E5AB' },
  'palette-hip-hop':     { from: '#0A0A0A', to: '#8888B8' },
  'palette-electronic':  { from: '#000814', to: '#00CCFF' },
  'palette-rnb':         { from: '#1A0022', to: '#EAD2D2' },
  'palette-arabesque':   { from: '#00111A', to: '#FFAA00' },
  'palette-country':     { from: '#333333', to: '#FFBF00' },
}

export function PalettePicker() {
  const { palette, setPalette } = usePalette()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      {(Object.keys(PALETTE_META) as Palette[]).map((key) => {
        const meta = PALETTE_META[key]
        const grad = PALETTE_GRADIENT[key]
        const isActive = palette === key
        const gradientCss = `linear-gradient(to right, ${grad.from}, ${grad.to})`

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              border: `1.5px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
              background: isActive
                ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))'
                : 'var(--color-bg-elevated)',
              cursor: 'pointer',
              transition: 'border-color 150ms ease, background 150ms ease',
              textAlign: 'left',
            }}
          >
            {/* Pürüzsüz gradient şerit */}
            <span
              aria-hidden="true"
              style={{
                display: 'block',
                flexShrink: 0,
                width: '48px',
                height: '28px',
                borderRadius: '4px',
                background: gradientCss,
                border: '1px solid rgba(255,255,255,0.08)',
              }}
            />

            {/* İsim + açıklama */}
            <span style={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
              <span
                style={{
                  fontSize: 'var(--text-xs)',
                  fontWeight: 'var(--font-semibold)',
                  fontFamily: 'var(--font-geist-mono)',
                  letterSpacing: '0.04em',
                  color: isActive ? 'var(--color-accent)' : 'var(--color-text-primary)',
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {meta.label}
              </span>
              <span
                style={{
                  fontSize: 'var(--text-xs)',
                  color: 'var(--color-text-tertiary)',
                  lineHeight: 1.3,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {meta.description}
              </span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
