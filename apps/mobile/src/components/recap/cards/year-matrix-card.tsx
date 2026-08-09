import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapYearMatrix } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

function fmt(v: number | null): string {
  return v === null ? '—' : formatNumber(v)
}

export function RecapYearMatrixCard({ data }: { data: RecapYearMatrix }) {
  const reduced = usePrefersReducedMotion()
  const cells = [
    { label: 'TOPLAM', value: fmt(data.minutes), unit: 'DAKİKA', pos: styles.tl },
    {
      label: 'EN ÇOK KEŞİF',
      value: fmt(data.newArtists),
      unit: data.newArtists === null ? undefined : 'YENİ SANATÇI',
      pos: styles.tr,
    },
    { label: 'EN UZUN SERİ', value: fmt(data.streakDays), unit: 'GÜN', pos: styles.bl },
    { label: 'ZİRVE GÜN', value: data.peakDayLabel ?? '—', pos: styles.br },
  ]

  return (
    <RecapCardFrame backgroundColor="#0a0910" style={recapCardChrome.pad}>
      <LinearGradient
        colors={['rgba(124,92,255,0.08)', 'transparent', 'rgba(255,255,255,0.03)']}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      <View style={styles.grid}>
        {cells.map((c, i) => (
          <MatrixCell
            key={c.label}
            label={c.label}
            value={c.value}
            unit={c.unit}
            style={c.pos}
            delay={i * 60}
            reduced={reduced}
          />
        ))}
      </View>
    </RecapCardFrame>
  )
}

function MatrixCell({
  label,
  value,
  unit,
  style,
  delay,
  reduced,
}: {
  label: string
  value: string
  unit?: string
  style: ViewStyle
  delay: number
  reduced: boolean
}) {
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current
  const translateY = useRef(new Animated.Value(reduced ? 0 : 16)).current

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 280, delay, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, stiffness: 380, damping: 34, delay, useNativeDriver: true }),
    ]).start()
  }, [reduced, delay, opacity, translateY])

  return (
    <Animated.View style={[styles.cell, style, { opacity, transform: [{ translateY }] }]}>
      <Text style={styles.label}>{label}</Text>
      <RecapBigText style={styles.value}>{value}</RecapBigText>
      {unit ? <Text style={styles.unit}>{unit}</Text> : null}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  grid: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: '50%',
    padding: space[3],
    justifyContent: 'center',
  },
  tl: { alignItems: 'flex-start', justifyContent: 'flex-start' },
  tr: { alignItems: 'flex-end', justifyContent: 'flex-start' },
  bl: { alignItems: 'flex-start', justifyContent: 'flex-end' },
  br: { alignItems: 'flex-end', justifyContent: 'flex-end' },
  label: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textTertiary,
    marginBottom: space[2],
  },
  value: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  unit: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.45)',
    marginTop: space[1],
  },
})
