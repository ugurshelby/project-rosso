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

import React, { useState, useEffect } from 'react'
import {
  Animated,
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { colors, radius, sizing, space } from '@/theme/tokens'
import { haptics, springs } from '@/theme/physics'
import { usePressPhysics } from './use-press-physics'
import {
  ALL_PERIODS,
  PERIOD_LABELS,
  isPeriodLocked,
  periodSubLabel,
  type Period,
} from '@/lib/period'
import { Text } from './text'

const RAY_PADDING = 3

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
  const aktifIndex = Math.max(0, ALL_PERIODS.indexOf(value))
  const [kayma] = useState(() => new Animated.Value(aktifIndex))
  const [segmentGenislik, setSegmentGenislik] = useState(0)
  const reduceMotion = usePressPhysics('control').reduceMotion

  const olc = (e: LayoutChangeEvent) => {
    const ic = e.nativeEvent.layout.width - RAY_PADDING * 2
    if (ic > 0) setSegmentGenislik(ic / ALL_PERIODS.length)
  }

  useEffect(() => {
    if (reduceMotion) {
      kayma.setValue(aktifIndex)
      return
    }
    Animated.spring(kayma, { ...springs.move, toValue: aktifIndex }).start()
  }, [aktifIndex, kayma, reduceMotion])

  return (
    <View>
      <View
        style={styles.bar}
        onLayout={olc}
        accessibilityRole="tablist"
        accessibilityLabel="Period"
      >
        {/* Kayan pill — Apple Design akışkan yay fiziği */}
        {segmentGenislik > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.segmentPill,
              {
                width: segmentGenislik,
                transform: [
                  {
                    translateX: kayma.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, segmentGenislik],
                    }),
                  },
                ],
              },
            ]}
          />
        ) : null}

        {ALL_PERIODS.map((p) => {
          const aktif = p === value
          const kilitli = isPeriodLocked(p, allowed)

          return (
            <PeriodButton
              key={p}
              period={p}
              active={aktif}
              locked={kilitli}
              onPress={() => (kilitli ? onLockedPress?.(p) : onChange(p))}
            />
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

function PeriodButton({
  period,
  active,
  locked,
  onPress,
}: {
  period: Period
  active: boolean
  locked: boolean
  onPress: () => void
}) {
  const bas = usePressPhysics('control')

  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => {
        if (!active && !locked) haptics.selection()
        bas.handlers.onPressIn()
      }}
      onPressOut={bas.handlers.onPressOut}
      accessibilityRole="tab"
      accessibilityState={{ selected: active, disabled: locked }}
      accessibilityLabel={
        locked ? `${PERIOD_LABELS[period]} — kilitli` : PERIOD_LABELS[period]
      }
      style={[styles.segment, locked && styles.segmentLocked]}
    >
      <Animated.View
        style={[
          styles.segmentInner,
          bas.style,
        ]}
      >
        {locked ? (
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
            active
              ? colors.textPrimary
              : locked
                ? colors.textTertiary
                : colors.textSecondary
          }
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {PERIOD_LABELS[period]}
        </Text>
      </Animated.View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    gap: 0,
    padding: RAY_PADDING,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  segmentPill: {
    position: 'absolute',
    left: RAY_PADDING,
    top: RAY_PADDING,
    bottom: RAY_PADDING,
    backgroundColor: '#1F1C2C',
    borderRadius: radius.full,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowColor: '#000000',
    shadowOpacity: 0.38,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 3,
  },
  segment: {
    flex: 1,
    minHeight: sizing.touchTarget,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[1],
  },
  segmentInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    gap: 3,
  },
  segmentLocked: { opacity: 0.55 },
  lockIcon: { marginRight: 2 },
  sub: { marginTop: space[2], textAlign: 'center' },
})
