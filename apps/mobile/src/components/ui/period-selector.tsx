/**
 * Dönem seçici — Haftalık · Aylık · Yıllık · Tüm Zamanlar.
 *
 * Web karşılığı: `src/components/recap/period-selector.tsx`
 * (§0: aynı dönemler, aynı etiketler, aynı alt bağlam metni).
 *
 * mobil-design.md:
 *   §7    kilitli dönem **gizlenmez**, mühürlü görünür (kilit ikonu + soluk)
 *   §6.2  her segment ≥44pt dokunma hedefi
 *   §4    aktif segment accent alır — bu bir DURUM göstergesidir, meşru
 *
 * ⚠ 4 dönem tek şeride sığmayabilir (dar ekran). Bu yüzden yatay kaydırma
 *   DEĞİL, `flexWrap` kullanılmaz — segmentler `flex: 1` ile bölüşür ve
 *   metin `adjustsFontSizeToFit` ile küçülür. Yatay scroll YASAK (§18).
 */

import React from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, sizing, space } from '@/theme/tokens'
import {
  ALL_PERIODS,
  PERIOD_LABELS,
  isPeriodLocked,
  periodSubLabel,
  type Period,
} from '@/lib/period'
import { Text } from './text'

export function PeriodSelector({
  value,
  onChange,
  allowed = ALL_PERIODS,
  onLockedPress,
  showSubLabel = true,
}: {
  value: Period
  onChange: (p: Period) => void
  /** Faz kilidi: hangi dönemler AÇIK. Kilitli olanlar mühürlü görünür (§7). */
  allowed?: Period[]
  /** Kilitli döneme dokunulunca — "bu ne zaman açılır" anlatmak için */
  onLockedPress?: (p: Period) => void
  showSubLabel?: boolean
}) {
  const alt = showSubLabel ? periodSubLabel(value) : null

  return (
    <View>
      <View style={styles.bar} accessibilityRole="tablist" accessibilityLabel="Dönem seçimi">
        {ALL_PERIODS.map((p) => {
          const aktif = p === value
          const kilitli = isPeriodLocked(p, allowed)

          return (
            <Pressable
              key={p}
              onPress={() => (kilitli ? onLockedPress?.(p) : onChange(p))}
              accessibilityRole="tab"
              accessibilityState={{ selected: aktif, disabled: kilitli }}
              accessibilityLabel={
                kilitli ? `${PERIOD_LABELS[p]} — kilitli` : PERIOD_LABELS[p]
              }
              style={({ pressed }) => [
                styles.segment,
                aktif && styles.segmentActive,
                kilitli && styles.segmentLocked,
                pressed && styles.pressed,
              ]}
            >
              {kilitli ? (
                <Ionicons
                  name="lock-closed"
                  size={11}
                  color={colors.textTertiary}
                  style={styles.lockIcon}
                />
              ) : null}
              <Text
                variant="label"
                color={
                  aktif ? colors.accentFg : kilitli ? colors.textTertiary : colors.textSecondary
                }
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {PERIOD_LABELS[p]}
              </Text>
            </Pressable>
          )
        })}
      </View>

      {alt ? (
        <Text variant="eyebrow" style={styles.sub}>
          {alt}
        </Text>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: space[1],
    padding: space[1],
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segment: {
    flex: 1,
    minHeight: sizing.touchTarget,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 3,
    paddingHorizontal: space[1],
  },
  segmentActive: { backgroundColor: colors.accent },
  /** Kilitli: soluk ama GÖRÜNÜR — gizlemek düzeni bozardı (§7). */
  segmentLocked: { opacity: 0.55 },
  lockIcon: { marginRight: 1 },
  pressed: { opacity: 0.72 },
  sub: { marginTop: space[2] },
})
