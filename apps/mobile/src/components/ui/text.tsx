/**
 * Tipografi — tek metin bileşeni, rol tabanlı varyantlar.
 *
 * mobil-design.md §5: gövde ≥16px · mutlak taban 14px · en fazla 3 boyut,
 * gerisi ağırlık/renkle. §4: istatistik sayıları accent ALMAZ.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 */

import React from 'react'
import { Text as RNText, type TextProps } from 'react-native'
import { colors, fontRole, fontSize } from '@/theme/tokens'

export type TextVariant =
  | 'display'
  | 'title'
  | 'heading'
  | 'body'
  | 'label'
  | 'eyebrow'
  | 'num'

const textStyles: Record<TextVariant, object> = {
  display: {
    fontSize: fontSize['3xl'],
    fontWeight: '800',
    letterSpacing: -1,
    color: colors.textPrimary,
  },
  title: {
    fontSize: fontSize['2xl'],
    fontWeight: '700',
    letterSpacing: -0.5,
    color: colors.textPrimary,
  },
  heading: { fontSize: fontSize.lg, fontWeight: '700', color: colors.textPrimary },
  body: { fontSize: fontSize.base, lineHeight: 24, color: colors.textPrimary },
  label: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  /**
   * Eyebrow — küçük üst etiket. §5: 12px YALNIZ etiket/eyebrow'da (gövde değil).
   * ⚠ `textTransform: 'uppercase'` YASAK (dashboard §4) — metin zaten büyük
   * yazılmış hâlde gelir, dönüştürme yapılmaz.
   */
  eyebrow: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    ...fontRole.eyebrow,
  },
  /** İstatistik/metrik sayısı — mono + tabular (§4). Accent ALMAZ. */
  num: {
    fontSize: fontSize.xl,
    color: colors.textPrimary,
    ...fontRole.numeric,
  },
}

export function Text({
  variant = 'body',
  style,
  color,
  ...rest
}: TextProps & { variant?: TextVariant; color?: string }) {
  return <RNText style={[textStyles[variant], color ? { color } : null, style]} {...rest} />
}
