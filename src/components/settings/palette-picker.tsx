'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'

export function PalettePicker() {
  const { palette, setPalette } = usePalette()

  return (
    <div className="space-y-3">
      {(Object.keys(PALETTE_META) as Palette[]).map((key) => {
        const meta = PALETTE_META[key]
        const isActive = palette === key

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            className="w-full text-left"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px 14px',
              borderRadius: 'var(--radius-lg)',
              border: `1.5px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
              background: isActive ? 'var(--color-accent-muted)' : 'var(--color-bg-elevated)',
              cursor: 'pointer',
              transition: 'border-color 150ms ease, background 150ms ease',
            }}
          >
            {/* Renk önizleme */}
            <span
              style={{
                display: 'flex',
                flexShrink: 0,
                width: 44,
                height: 44,
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
                border: '1px solid rgba(0,0,0,0.08)',
              }}
            >
              <span style={{ flex: 1, background: meta.bg }} />
              <span style={{ flex: 1, background: meta.accent }} />
            </span>

            {/* Etiket + açıklama */}
            <span style={{ flex: 1, minWidth: 0 }}>
              <span
                style={{
                  display: 'block',
                  fontSize: 'var(--text-sm)',
                  fontWeight: 'var(--font-semibold)',
                  color: 'var(--color-text-primary)',
                  lineHeight: 1.3,
                }}
              >
                {meta.label}
              </span>
              <span
                style={{
                  display: 'block',
                  fontSize: 'var(--text-xs)',
                  color: 'var(--color-text-tertiary)',
                  marginTop: 2,
                }}
              >
                {meta.description}
              </span>
            </span>

            {/* Aktif göstergesi */}
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                border: `2px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
                background: isActive ? 'var(--color-accent)' : 'transparent',
                flexShrink: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 150ms ease',
              }}
            >
              {isActive && (
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M2 5l2.5 2.5L8 3" stroke="var(--color-accent-fg)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
