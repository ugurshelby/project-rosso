import React, { useEffect, useMemo, useState } from 'react'
import { Animated, Platform, StyleSheet, View, useWindowDimensions } from 'react-native'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { RecapBigAnimatedText, RecapBigText } from '../recap-big-text'
import { RecapStatGrid } from '../recap-stat-grid'
import type { RecapManifestoEnriched } from '@/lib/recap-types'
import type { RecapStatCellData } from '@/lib/recap-stat-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 2 — sinematik manifesto poster (web parite).
 * Hero dakika + stat-grid; açıklama cümlesi yok.
 */
export function RecapManifestoCard({
  data,
  periodLabel,
}: {
  data: RecapManifestoEnriched
  periodLabel?: string
}) {
  const reduced = usePrefersReducedMotion()
  const eyebrow = periodLabel?.toLocaleUpperCase('en-US')
  const statCells = useMemo(() => buildStatCells(data), [data])

  return (
    <RecapCardFrame>
      <RecapCardGlow />
      <View style={styles.content}>
        <View style={styles.poster}>
          {eyebrow ? (
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowRule} />
              <RecapBigText style={styles.eyebrow}>{eyebrow}</RecapBigText>
              <View style={styles.eyebrowRule} />
            </View>
          ) : null}

          <View style={styles.heroStack}>
            <View style={styles.hero}>
              <AnimatedMinutes value={data.minutes} reduced={reduced} />
              <RecapBigText style={styles.heroUnit}>MINUTES</RecapBigText>
            </View>
            <View style={styles.heroHorizon} />
          </View>

          <FadeIn delay={200} reduced={reduced}>
            <RecapStatGrid cells={statCells} />
          </FadeIn>
        </View>
      </View>
    </RecapCardFrame>
  )
}

function buildStatCells(data: RecapManifestoEnriched): RecapStatCellData[] {
  const cells: RecapStatCellData[] = [
    { value: formatNumber(data.tracks), label: 'songs' },
    { value: formatNumber(data.artists), label: 'artists' },
  ]

  if (data.dominant_genre) {
    cells.push({
      value: data.dominant_genre.toLocaleLowerCase('en-US'),
      label: 'dominant genre',
      variant: 'genre',
    })
  }

  if (data.genre_count) {
    cells.push({ value: formatNumber(data.genre_count), label: 'unique genres' })
  }

  if (data.new_artists) {
    cells.push({ value: formatNumber(data.new_artists), label: 'new artists' })
  }

  if (data.listening_age) {
    cells.push({ value: formatNumber(data.listening_age), label: 'your music age' })
  }

  return cells
}

function AnimatedMinutes({ value, reduced }: { value: number; reduced: boolean }) {
  const { width } = useWindowDimensions()
  const heroFontSize = useMemo(() => {
    const base = Math.min(width * 0.18, 96)
    return Math.max(base, 36)
  }, [width])

  if (reduced) {
    return (
      <RecapBigText style={[styles.heroValue, { fontSize: heroFontSize }]} minScale={0.45}>
        {formatNumber(value)}
      </RecapBigText>
    )
  }
  return <AnimatedMinutesCounter value={value} fontSize={heroFontSize} />
}

function AnimatedMinutesCounter({ value, fontSize: heroFontSize }: { value: number; fontSize: number }) {
  const [display, setDisplay] = useState(0)
  const animated = useMemo(() => new Animated.Value(0), [])

  useEffect(() => {
    animated.setValue(0)
    const id = animated.addListener(({ value: v }) => setDisplay(Math.round(v)))
    Animated.spring(animated, {
      toValue: value,
      stiffness: 380,
      damping: 34,
      useNativeDriver: false,
    }).start()
    return () => animated.removeListener(id)
  }, [value, animated])

  return (
    <RecapBigAnimatedText
      style={[styles.heroValue, { fontSize: heroFontSize }]}
      minScale={0.45}
    >
      {formatNumber(display)}
    </RecapBigAnimatedText>
  )
}

function FadeIn({
  children,
  delay,
  reduced,
}: {
  children: React.ReactNode
  delay: number
  reduced: boolean
}) {
  if (reduced) {
    return <View>{children}</View>
  }
  return <FadeInAnimated delay={delay}>{children}</FadeInAnimated>
}

function FadeInAnimated({
  children,
  delay,
}: {
  children: React.ReactNode
  delay: number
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
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: space[4],
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space[2],
  },
  poster: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    width: '100%',
    maxWidth: 380,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    width: '72%',
  },
  eyebrowRule: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  eyebrow: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textTertiary,
  },
  heroStack: {
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: space[2],
  },
  hero: {
    alignItems: 'center',
    gap: 2,
    width: '100%',
  },
  heroValue: {
    fontFamily: fontFamily.analytics,
    color: colors.textPrimary,
    letterSpacing: 0.5,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
    width: '100%',
  },
  heroUnit: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 2.5,
    color: colors.textTertiary,
  },
  heroHorizon: {
    width: 64,
    height: 1.5,
    marginTop: space[2],
    backgroundColor: 'rgba(255,255,255,0.35)',
    shadowColor: colors.glowWhite,
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
})
