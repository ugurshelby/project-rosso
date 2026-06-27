'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'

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
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(min(120px, calc(50% - 8px)), 1fr))',
        gap: 'var(--space-3)',
      }}
    >
      {(Object.keys(PALETTE_META) as Palette[]).map((key) => {
        const meta = PALETTE_META[key]
        const grad = PALETTE_GRADIENT[key]
        const isActive = palette === key
        const gradientCss = `linear-gradient(135deg, ${grad.from} 0%, ${grad.to} 100%)`

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            title={meta.label}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'stretch',
              gap: 0,
              padding: 0,
              borderRadius: 'var(--radius-md)',
              border: `2px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
              background: 'var(--color-bg-base)',
              cursor: 'pointer',
              overflow: 'hidden',
              transition: 'border-color 200ms cubic-bezier(0.32, 0.72, 0, 1), transform 150ms cubic-bezier(0.32, 0.72, 0, 1), box-shadow 200ms ease',
              boxShadow: isActive
                ? '0 0 0 1px var(--color-accent), 0 4px 16px color-mix(in srgb, var(--color-accent) 25%, transparent)'
                : '0 1px 4px rgba(0,0,0,0.2)',
              transform: isActive ? 'translateY(-1px)' : undefined,
            }}
          >
            {/* Gradient swatch — büyük, card üstü */}
            <span
              aria-hidden="true"
              style={{
                display: 'block',
                width: '100%',
                height: '56px',
                background: gradientCss,
                position: 'relative',
              }}
            >
              {/* Active check mark overlay */}
              {isActive && (
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(0,0,0,0.28)',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M3 8.5l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              )}
            </span>

            {/* Label + description */}
            <span
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 2,
                padding: '8px 10px',
                background: isActive
                  ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))'
                  : 'var(--color-bg-elevated)',
                transition: 'background 200ms ease',
                textAlign: 'left',
              }}
            >
              <span
                style={{
                  fontSize: '11px',
                  fontWeight: 'var(--font-semibold)',
                  fontFamily: 'var(--font-geist-mono, monospace)',
                  letterSpacing: '0.03em',
                  color: isActive ? 'var(--color-accent)' : 'var(--color-text-primary)',
                  lineHeight: 1.2,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  transition: 'color 200ms ease',
                }}
              >
                {meta.label}
              </span>
              <span
                style={{
                  fontSize: '10px',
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
