'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'

const PALETTE_GRADIENT: Record<Palette, { from: string; mid: string; to: string }> = {
  'palette-v1':          { from: '#0A0A0A', mid: '#7a4f0a', to: '#F59E0B' },
  'palette-v2':          { from: '#013e37', mid: '#1a6b5c', to: '#ffefb3' },
  'palette-jazz':        { from: '#000080', mid: '#3b4fa0', to: '#D1B28F' },
  'palette-blues':       { from: '#800000', mid: '#3d0000', to: '#1a0000' },
  'palette-metal':       { from: '#1a2a35', mid: '#6b8fa0', to: '#FFFFFF' },
  'palette-folk':        { from: '#A52A2A', mid: '#7a4a2a', to: '#D1B28F' },
  'palette-alternative': { from: '#000000', mid: '#404040', to: '#808080' },
  'palette-classical':   { from: '#FFFFFF', mid: '#c97a5a', to: '#A52A2A' },
  'palette-pop':         { from: '#2a0a14', mid: '#8a3050', to: '#FFC0CB' },
  'palette-latin':       { from: '#D2143A', mid: '#c07030', to: '#F3E5AB' },
  'palette-hip-hop':     { from: '#0A0A0A', mid: '#3a3a60', to: '#8888B8' },
  'palette-electronic':  { from: '#000814', mid: '#003355', to: '#00CCFF' },
  'palette-rnb':         { from: '#1A0022', mid: '#6a3050', to: '#EAD2D2' },
  'palette-arabesque':   { from: '#00111A', mid: '#1a4a30', to: '#FFAA00' },
  'palette-country':     { from: '#333333', mid: '#7a6020', to: '#FFBF00' },
}

// "Jazz — Deep Ocean" → { genre: "Jazz", sub: "Deep Ocean" }
function splitLabel(label: string): { genre: string; sub: string } {
  const idx = label.indexOf(' — ')
  if (idx === -1) {
    // "Rosso Amber Dark" → genre: "Rosso", sub: "Amber Dark"
    const parts = label.split(' ')
    return { genre: parts[0] ?? label, sub: parts.slice(1).join(' ') }
  }
  return { genre: label.slice(0, idx), sub: label.slice(idx + 3) }
}

export function PalettePicker() {
  const { palette, setPalette } = usePalette()

  return (
    <>
      <style>{`
        @keyframes gradientShift {
          0%   { background-position: 0% 50%; }
          50%  { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .palette-swatch-animated {
          background-size: 200% 200%;
          animation: gradientShift 4s ease infinite;
        }
        .palette-swatch-animated:hover {
          animation-duration: 2s;
        }
        @media (prefers-reduced-motion: reduce) {
          .palette-swatch-animated {
            animation: none !important;
            background-size: 100% 100% !important;
          }
        }
      `}</style>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 'var(--space-3)',
        }}
      >
        {(Object.keys(PALETTE_META) as Palette[]).map((key) => {
          const meta = PALETTE_META[key]
          const grad = PALETTE_GRADIENT[key]
          const isActive = palette === key
          const { genre, sub } = splitLabel(meta.label)
          const gradientCss = `linear-gradient(135deg, ${grad.from} 0%, ${grad.mid} 50%, ${grad.to} 100%)`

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
                transition: 'border-color 200ms ease, transform 150ms ease, box-shadow 200ms ease',
                boxShadow: isActive
                  ? '0 0 0 1px var(--color-accent), 0 4px 16px color-mix(in srgb, var(--color-accent) 25%, transparent)'
                  : '0 1px 4px rgba(0,0,0,0.2)',
                transform: isActive ? 'translateY(-1px)' : undefined,
              }}
            >
              {/* Animasyonlu gradyan swatch */}
              <span
                aria-hidden="true"
                className="palette-swatch-animated"
                style={{
                  display: 'block',
                  width: '100%',
                  height: '48px',
                  background: gradientCss,
                  position: 'relative',
                }}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    style={{
                      position: 'absolute', inset: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(0,0,0,0.28)',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path d="M3 8.5l3.5 3.5 6.5-7" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </span>

              {/* H1/H2 tipografi */}
              <span
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1,
                  padding: '6px 8px',
                  background: isActive
                    ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))'
                    : 'var(--color-bg-elevated)',
                  transition: 'background 200ms ease',
                  textAlign: 'left',
                  minHeight: '44px',
                  justifyContent: 'center',
                }}
              >
                <span
                  style={{
                    fontSize: '11px',
                    fontWeight: 800,
                    fontFamily: 'var(--font-geist-mono, monospace)',
                    letterSpacing: '0.04em',
                    color: isActive ? 'var(--color-accent)' : 'var(--color-text-primary)',
                    lineHeight: 1.2,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    transition: 'color 200ms ease',
                    textTransform: 'uppercase',
                  }}
                >
                  {genre}
                </span>
                {sub && (
                  <span
                    style={{
                      fontSize: '9px',
                      fontWeight: 400,
                      fontFamily: 'var(--font-geist-mono, monospace)',
                      color: 'var(--color-text-tertiary)',
                      lineHeight: 1.3,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      letterSpacing: '0.02em',
                    }}
                  >
                    {sub}
                  </span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
