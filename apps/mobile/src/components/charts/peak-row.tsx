/**
 * Zirve satırı — grafiğin üstündeki "en yoğun an" özeti.
 *
 * Web karşılığı: `insights-row.tsx` → `insightPeakRow`
 * (eyebrow "Zirve Saat" + büyük değer + dinleme sayısı).
 *
 * mobil-design.md §4: değer **accent almaz** (istatistik sayısıdır);
 * yalnız eyebrow accent alır — o "neye baktığını" işaretler.
 */

import React from 'react'
import { StyleSheet, View } from 'react-native'
import { colors, fontSize, space } from '@/theme/tokens'
import { Text } from '@/components/ui'
import { formatNumber } from '@/lib/format'

export function PeakRow({
  label,
  value,
  hint,
}: {
  /** Eyebrow — "Zirve Saat", "En Yoğun Gün"… */
  label: string
  /** Büyük değer — "20:00 – 21:00" */
  value: string
  /** Alt satır — ham sayı (isteğe bağlı) */
  hint?: { count: number; unit: string }
}) {
  return (
    <View style={styles.wrap}>
      <Text variant="eyebrow" color={colors.accent}>
        {label}
      </Text>
      <Text variant="num" style={styles.value} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        {value}
      </Text>
      {hint ? (
        <Text variant="label" color={colors.textTertiary} style={styles.hint}>
          {formatNumber(hint.count)} {hint.unit}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginBottom: space[4] },
  value: { fontSize: fontSize['2xl'], marginTop: space[1] },
  hint: { marginTop: space[1] },
})
