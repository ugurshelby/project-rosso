import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import { RecapBigAnimatedText } from '../recap-big-text'
import type { RecapStreak } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapDayLabel } from '@/lib/recap-parse'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const MAX_DOTS = 48
const AMBER = '#e8a04a'

export function RecapStreakCard({ data }: { data: RecapStreak }) {
  const reduced = usePrefersReducedMotion()
  const dots = Math.min(data.days, MAX_DOTS)
  const scale = useRef(new Animated.Value(reduced ? 1 : 0.94)).current
  const labelOpacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, stiffness: 380, damping: 34, useNativeDriver: true }),
      Animated.timing(labelOpacity, { toValue: 1, duration: 300, delay: 80, useNativeDriver: true }),
    ]).start()
  }, [reduced, scale, labelOpacity])

  return (
    <RecapCardFrame backgroundColor="#050506" style={recapCardChrome.pad}>
      <View style={styles.dots} pointerEvents="none">
        {Array.from({ length: dots }, (_, i) => (
          <View key={i} style={styles.dot} />
        ))}
      </View>
      <View style={styles.glow} pointerEvents="none" />

      <View style={styles.content}>
        {/* §19.6: 96px sayı — 360px ekranda 3 haneli değer kırpılıyordu. */}
        <RecapBigAnimatedText style={[styles.number, { transform: [{ scale }] }]}>
          {data.days}
        </RecapBigAnimatedText>
        <Animated.View style={{ opacity: labelOpacity }}>
          <Text style={styles.label}>GÜN ARA VERMEDEN</Text>
          <Text style={styles.range}>
            {formatRecapDayLabel(data.start)} — {formatRecapDayLabel(data.end)}
          </Text>
        </Animated.View>
      </View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  dots: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignContent: 'center',
    gap: 6,
    opacity: 0.12,
    padding: space[6],
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: AMBER,
  },
  glow: {
    position: 'absolute',
    alignSelf: 'center',
    top: '32%',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: AMBER,
    opacity: 0.12,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    // Kimlik fontu — Archivo Black tek kesim olduğu için `fontWeight`
    // VERİLMEZ (sahte kalınlaştırma harfleri bulanıklaştırır, §20.1).
    fontFamily: fontFamily.display,
    fontSize: 96,
    color: colors.textPrimary,
    letterSpacing: -4,
    textShadowColor: AMBER,
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 24,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    letterSpacing: 0.12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: space[4],
  },
  range: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: space[3],
    letterSpacing: 0.06,
  },
})
