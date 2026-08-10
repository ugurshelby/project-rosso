import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native'
import { RecapBigText } from './recap-big-text'
import type { RecapStatCellData } from '@/lib/recap-stat-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { colors, fontSize, space } from '@/theme/tokens'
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
    <View style={[styles.grid, { gap: width >= 768 ? space[4] : space[3] }]}>
      {cells.map((cell, i) => {
        const valueStyle = cell.variant === 'genre' ? styles.valueGenre : styles.value
        const inner = (
          <>
            <RecapBigText style={valueStyle} minScale={0.55}>
              {cell.value}
            </RecapBigText>
            <RecapBigText style={styles.label} minScale={0.7}>
              {trUpper(cell.label)}
            </RecapBigText>
          </>
        )

        if (reduced || !animate) {
          return (
            <View key={`${cell.label}-${i}`} style={[styles.cell, { width: cellWidth }]}>
              {inner}
            </View>
          )
        }

        return (
          <AnimatedStatCell key={`${cell.label}-${i}`} delay={i * 50} width={cellWidth}>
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
  const translateY = useMemo(() => new Animated.Value(12), [])

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 320, delay, useNativeDriver: true }),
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
    width: '100%',
    maxWidth: 400,
  },
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: space[3],
    paddingHorizontal: space[2],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginBottom: space[2],
  },
  value: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.lg,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  valueGenre: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.base,
    fontWeight: '700',
    color: 'rgba(244,244,245,0.9)',
    textAlign: 'center',
  },
  label: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.6,
    color: 'rgba(244,244,245,0.38)',
    textAlign: 'center',
  },
})
