import React, { useEffect, useMemo } from 'react'
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import type { RecapStatCellData } from '@/lib/recap-stat-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'
import { trUpper } from '@/lib/tr-case'

export type { RecapStatCellData } from '@/lib/recap-stat-types'

export function RecapStatGrid({
  cells,
  animate = true,
}: {
  cells: RecapStatCellData[]
  animate?: boolean
}) {
  const reduced = usePrefersReducedMotion()
  const { width } = useWindowDimensions()
  const columns = width >= 768 ? 3 : 2
  const cellWidth = `${columns === 3 ? 31 : 48}%` as `${number}%`

  if (cells.length === 0) return null

  return (
    <View style={styles.grid}>
      {cells.map((cell, i) => {
        const isGenre = cell.variant === 'genre'
        const inner = (
          <View style={styles.innerContent}>
            {/* 1px üst ışık çizgisi — ışığın değdiği üst kenar */}
            <View pointerEvents="none" style={styles.topLightSheen} />
            <Text
              style={isGenre ? styles.valueGenre : styles.value}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {cell.value}
            </Text>
            <Text
              style={styles.label}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {trUpper(cell.label)}
            </Text>
          </View>
        )

        if (reduced || !animate) {
          return (
            <View key={`${cell.label}-${i}`} style={[styles.cell, { width: cellWidth }]}>
              {inner}
            </View>
          )
        }

        return (
          <AnimatedStatCell key={`${cell.label}-${i}`} delay={i * 45} width={cellWidth}>
            {inner}
          </AnimatedStatCell>
        )
      })}
    </View>
  )
}

function AnimatedStatCell({
  children,
  delay,
  width,
}: {
  children: React.ReactNode
  delay: number
  width: `${number}%`
}) {
  const opacity = useMemo(() => new Animated.Value(0), [])
  const translateY = useMemo(() => new Animated.Value(10), [])

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 280, delay, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: 0,
        stiffness: 380,
        damping: 34,
        delay,
        useNativeDriver: true,
      }),
    ]).start()
  }, [delay, opacity, translateY])

  return (
    <Animated.View
      style={[styles.cell, { width }, { opacity, transform: [{ translateY }] }]}
    >
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[2], // 8pt ritim
    width: '100%',
    maxWidth: 380,
  },
  cell: {
    /* CinematicCard cam yapısı: rgba(22, 20, 31, 0.7) + 1px üst ışık + shadow.card */
    backgroundColor: 'rgba(22, 20, 31, 0.7)',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderTopColor: 'rgba(255, 255, 255, 0.18)',
    ...shadow.card,
    overflow: 'hidden',
  },
  innerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: space[2], // 8pt dikey ritim (sıkılaştırılmış)
    paddingHorizontal: space[3],
    minHeight: 58,
  },
  topLightSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  value: {
    fontFamily: fontFamily.analytics,
    fontSize: 28,
    lineHeight: 30,
    color: colors.textPrimary,
    letterSpacing: 0.2,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  valueGenre: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  label: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
    color: colors.textTertiary,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
})
