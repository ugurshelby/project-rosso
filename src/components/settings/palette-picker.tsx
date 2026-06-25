'use client'

import { usePalette, PALETTE_META, type Palette } from '@/components/theme/palette-provider'

// 10 adımlık renk skalası — colour-palettes.md gradyanlarından
const PALETTE_GRADIENT_COLORS: Record<Palette, string[]> = {
  'palette-v1': [
    '#0A0A0A', '#1a1206', '#2b1f0d', '#3d2e14', '#4e3d1b',
    '#6b5020', '#8a6826', '#a8802e', '#c99836', '#F59E0B',
  ],
  'palette-v2': [
    '#013e37', '#094840', '#115248', '#195d51', '#22685b',
    '#3a7d6e', '#569381', '#7daa97', '#b0cbbc', '#ffefb3',
  ],
  'palette-jazz': [
    '#000080', '#171482', '#2E2883', '#463D85', '#5D5186',
    '#746588', '#8B7A8A', '#A28E8B', '#B9A28D', '#D1B28F',
  ],
  'palette-blues': [
    '#800000', '#720000', '#630000', '#550000', '#470000',
    '#380000', '#2A0000', '#1C0000', '#0D0000', '#000000',
  ],
  'palette-metal': [
    '#ADD8E6', '#B6DCEC', '#C0E1F1', '#C9E6F5', '#D2EAF8',
    '#DBEFFB', '#E5F3FC', '#EEF8FE', '#F7FCFF', '#FFFFFF',
  ],
  'palette-folk': [
    '#A52A2A', '#AA3935', '#AF4841', '#B4574C', '#BA6757',
    '#BF7662', '#C4856E', '#C99479', '#CEA384', '#D1B28F',
  ],
  'palette-alternative': [
    '#000000', '#0E0E0E', '#1C1C1C', '#2A2A2A', '#393939',
    '#474747', '#555555', '#636363', '#727272', '#808080',
  ],
  'palette-classical': [
    '#FFFFFF', '#F6EBEB', '#EDD8D8', '#E4C4C4', '#DBB1B1',
    '#D29D9D', '#C98989', '#C07676', '#B76262', '#A52A2A',
  ],
  'palette-pop': [
    '#FFC0CB', '#FAAEBE', '#F59CB0', '#F08AA2', '#EB7995',
    '#E66787', '#E1557A', '#DC436C', '#D7315E', '#D1B28F',
  ],
  'palette-latin': [
    '#D2143A', '#D62E4F', '#DA4864', '#DF637A', '#E37D8F',
    '#E797A4', '#ECB1BA', '#F0CCCF', '#F4E6E4', '#F3E5AB',
  ],
  'palette-hip-hop': [
    '#0A0A0A', '#111118', '#181826', '#202034', '#282842',
    '#303050', '#46466A', '#5C5C84', '#72729E', '#8888B8',
  ],
  'palette-electronic': [
    '#000814', '#001433', '#002052', '#002C71', '#003890',
    '#0044AA', '#0055CC', '#0077DD', '#00AAEE', '#00CCFF',
  ],
  'palette-rnb': [
    '#1A0022', '#2D0040', '#40005E', '#5A007A', '#720090',
    '#8A2A8A', '#A25484', '#BA7E7E', '#D2A8A8', '#EAD2D2',
  ],
  'palette-arabesque': [
    '#00111A', '#002233', '#003344', '#004455', '#005566',
    '#336655', '#667744', '#998833', '#CC9922', '#FFAA00',
  ],
  'palette-country': [
    '#333333', '#4B462E', '#635A2A', '#7B6D25', '#948121',
    '#AC941C', '#C4A818', '#DCBB13', '#F4CF0F', '#FFBF00',
  ],
}

export function PalettePicker() {
  const { palette, setPalette } = usePalette()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {(Object.keys(PALETTE_META) as Palette[]).map((key) => {
        const meta = PALETTE_META[key]
        const colors = PALETTE_GRADIENT_COLORS[key]
        const isActive = palette === key
        const labelColor = colors[colors.length - 1]

        return (
          <button
            key={key}
            type="button"
            onClick={() => setPalette(key)}
            aria-pressed={isActive}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              border: `1.5px solid ${isActive ? 'var(--color-accent)' : 'var(--color-border)'}`,
              background: isActive ? 'color-mix(in srgb, var(--color-accent) 8%, var(--color-bg-elevated))' : 'var(--color-bg-elevated)',
              cursor: 'pointer',
              transition: 'border-color 150ms ease, background 150ms ease',
              textAlign: 'left',
            }}
          >
            {/* Genre adı */}
            <span
              style={{
                fontSize: 'var(--text-xs)',
                fontWeight: 'var(--font-semibold)',
                fontFamily: 'var(--font-geist-mono)',
                letterSpacing: '0.06em',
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
                height: '8px',
                borderRadius: '3px',
                overflow: 'hidden',
                gap: '1px',
              }}
            >
              {colors.map((color, i) => (
                <span key={i} style={{ flex: 1, background: color }} />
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
