import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapBigAnimatedText } from '../recap-big-text'
import type { RecapStreak } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapDayLabel } from '@/lib/recap-parse'
import { trUpper } from '@/lib/tr-case'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const FLOW_DOTS = 24

export function RecapStreakCard({ data }: { data: RecapStreak }) {
  const reduced = usePrefersReducedMotion()
  const { width, height } = useWindowDimensions()
  const heroSize = Math.min(width * 0.3, height * 0.2, 148)
  const visibleDots = Math.min(data.days, FLOW_DOTS)

  return (
    <RecapCardFrame backgroundColor={colors.bg}>
      <ContinuityBand dotCount={visibleDots} reduced={reduced} />

      <View style={styles.content}>
        <View style={styles.heroBlock}>
          <View style={styles.heroGlow} pointerEvents="none" />
          <HeroNumber value={data.days} fontSize={heroSize} reduced={reduced} />
          <Text style={styles.label}>{trUpper('days without a break')}</Text>
        </View>

        <Text style={styles.range}>
          {`${formatRecapDayLabel(data.start)} — ${formatRecapDayLabel(data.end)}`}
        </Text>
      </View>
    </RecapCardFrame>
  )
}

function ContinuityBand({
  dotCount,
  reduced,
}: {
  dotCount: number
  reduced: boolean
}) {
  const pulse = useMemo(() => new Animated.Value(reduced ? 0.55 : 0.35), [reduced])

  useEffect(() => {
    if (reduced) return
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.75, duration: 2400, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.35, duration: 2400, useNativeDriver: true }),
      ]),
    )
    loop.start()
    return () => loop.stop()
  }, [reduced, pulse])

  return (
    <View style={styles.flowBand} pointerEvents="none">
      <LinearGradient
        colors={[
          'transparent',
          'rgba(124,92,255,0.12)',
          'rgba(124,92,255,0.35)',
          'rgba(124,92,255,0.12)',
          'transparent',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={styles.flowLine}
      />
      <Animated.View style={[styles.flowPulse, { opacity: pulse }]}>
        <LinearGradient
          colors={['transparent', 'rgba(157,132,255,0.45)', 'transparent']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <View style={styles.flowDots}>
        {Array.from({ length: dotCount }, (_, i) => (
          <View
            key={i}
            style={[
              styles.flowDot,
              i === 0 || i === dotCount - 1 ? styles.flowDotEnd : null,
            ]}
          />
        ))}
      </View>
    </View>
  )
}

function HeroNumber({
  value,
  fontSize: heroFontSize,
  reduced,
}: {
  value: number
  fontSize: number
  reduced: boolean
}) {
  const scale = useMemo(() => new Animated.Value(reduced ? 1 : 0.92), [reduced])
  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, stiffness: 380, damping: 34, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }),
    ]).start()
  }, [reduced, scale, opacity])

  return (
    <Animated.View style={{ opacity, transform: [{ scale }] }}>
      <RecapBigAnimatedText
        style={[
          styles.number,
          {
            fontSize: heroFontSize,
            lineHeight: heroFontSize * 0.9,
          },
        ]}
        minScale={0.42}
      >
        {String(value)}
      </RecapBigAnimatedText>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  flowBand: {
    position: 'absolute',
    left: space[4],
    right: space[4],
    top: '38%',
    height: 3,
    justifyContent: 'center',
  },
  flowLine: {
    ...StyleSheet.absoluteFillObject,
    height: 2,
    top: '50%',
    marginTop: -1,
    borderRadius: 1,
  },
  flowPulse: {
    ...StyleSheet.absoluteFillObject,
    height: 2,
    top: '50%',
    marginTop: -1,
  },
  flowDots: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[1],
  },
  flowDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.accent,
    opacity: 0.55,
    shadowColor: colors.accent,
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  flowDotEnd: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    opacity: 0.85,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[8],
    paddingHorizontal: space[5],
  },
  heroBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    minHeight: 0,
  },
  heroGlow: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.accent,
    opacity: 0.14,
    shadowColor: colors.accent,
    shadowOpacity: 0.45,
    shadowRadius: 48,
    shadowOffset: { width: 0, height: 0 },
  },
  number: {
    fontFamily: fontFamily.display,
    color: colors.textPrimary,
    letterSpacing: -3,
    textAlign: 'center',
    textShadowColor: 'rgba(157,132,255,0.55)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 20,
  },
  label: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    letterSpacing: 2.2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: space[4],
    maxWidth: 280,
  },
  range: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
    textAlign: 'center',
    letterSpacing: 1.2,
    opacity: 0.72,
    maxWidth: 300,
  },
})
