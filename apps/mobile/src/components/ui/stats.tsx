/**
 * İstatistik kutusu · oran çubuğu — §4: sayılar accent ALMAZ, mono+tabular.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { colors, space } from '@/theme/tokens'
import { Card } from './card'
import { Text } from './text'
import { sharedStyles as styles } from './shared-styles'

/**
 * İstatistik kutusu — Bento ızgarasının yapı taşı.
 * §3.5: sayı mono + tabular. §3.1: sayı accent ALMAZ — accent yalnız
 * durum/aksiyon içindir. Bu yüzden `value` daima `textPrimary`.
 */
export function StatTile({
  value,
  label,
  hint,
  size = 'md',
  style,
}: {
  value: string
  label: string
  hint?: string
  size?: 'md' | 'lg'
  style?: ViewStyle
}) {
  return (
    <Card style={StyleSheet.flatten([styles.statTile, style])}>
      <Text
        variant="num"
        style={size === 'lg' ? styles.statValueLg : styles.statValueMd}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>
      <Text variant="eyebrow" style={{ marginTop: space[1] }}>
        {label}
      </Text>
      {hint ? (
        <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
          {hint}
        </Text>
      ) : null}
    </Card>
  )
}

// ── Oran çubuğu ──

/**
 * Yatay oran çubuğu — tür dağılımı, platform payı.
 * §3.6: kategori renkleri YALNIZ burada (bar/yüzde/tür etiketi) görünür.
 *
 * ⚠ Genişlik `flex` ile değil yüzde ile verilir; `width` animasyonu YASAK
 * (§8 layout animasyonu), ama statik `width` yüzdesi animasyon değildir.
 */
export function RatioBar({
  ratio,
  color = colors.accent,
  height = 8,
}: {
  ratio: number
  color?: string
  height?: number
}) {
  const pct = Math.max(0, Math.min(1, Number.isFinite(ratio) ? ratio : 0))
  return (
    <View style={[styles.ratioTrack, { height, borderRadius: height / 2 }]}>
      <View
        style={{
          width: `${pct * 100}%`,
          height: '100%',
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  )
}
