import React, { useEffect, useMemo, useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import type { RecapManifestoEnriched } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'

/**
 * Kart 2 — manifesto poster: tek kahraman ortada, uydu şerit, dipnotlar (H-FAZ 1).
 */
export function RecapManifestoCard({
  data,
  periodLabel,
}: {
  data: RecapManifestoEnriched
  periodLabel?: string
}) {
  const reduced = usePrefersReducedMotion()
  const eyebrow = periodLabel?.toLocaleUpperCase('tr-TR')

  const satelliteParts = [
    `${formatNumber(data.tracks)} şarkı`,
    `${formatNumber(data.artists)} sanatçı`,
  ]
  if (data.dominant_genre) {
    satelliteParts.push(data.dominant_genre.toLocaleLowerCase('tr-TR'))
  }
  const satellite = satelliteParts.join(' · ')

  return (
    <RecapCardFrame>
      <RecapCardGlow />
      <View style={styles.content}>
        <View style={styles.poster}>
          {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}

          <View style={styles.hero}>
            <AnimatedMinutes value={data.minutes} reduced={reduced} />
            <Text style={styles.heroUnit}>DAKİKA</Text>
          </View>

          <FadeIn delay={200} reduced={reduced}>
            <Text style={styles.satellite}>{satellite}</Text>
          </FadeIn>
        </View>

        <View style={styles.footnotes}>
          {data.car_sessions ? (
            <FadeIn delay={250} reduced={reduced}>
              <Text style={styles.footnote}>
                {`Bunun ${formatNumber(Math.round(data.car_hours ?? 0))} saatini arabada dinledin.`}
              </Text>
            </FadeIn>
          ) : null}
          {data.genre_count ? (
            <FadeIn delay={300} reduced={reduced}>
              <Text style={styles.footnote}>
                {`${formatNumber(data.genre_count)} farklı tür arasında dolaştın.`}
              </Text>
            </FadeIn>
          ) : null}
          {data.new_artists ? (
            <FadeIn delay={350} reduced={reduced}>
              <Text style={styles.footnote}>
                {`${formatNumber(data.new_artists)} sanatçıyla ilk kez tanıştın.`}
              </Text>
            </FadeIn>
          ) : null}
        </View>
      </View>
    </RecapCardFrame>
  )
}

function AnimatedMinutes({ value, reduced }: { value: number; reduced: boolean }) {
  if (reduced) {
    return <Text style={styles.heroValue}>{formatNumber(value)}</Text>
  }
  return <AnimatedMinutesCounter key={value} value={value} />
}

function AnimatedMinutesCounter({ value }: { value: number }) {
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

    return () => {
      animated.removeListener(id)
    }
  }, [value, animated])

  return <Text style={styles.heroValue}>{formatNumber(display)}</Text>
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
    <Animated.View style={{ opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: space[5],
    paddingTop: space[16],
    paddingBottom: space[20],
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
    width: '100%',
    maxWidth: 360,
  },
  eyebrow: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 2.4,
    color: 'rgba(244,244,245,0.45)',
    textTransform: 'uppercase',
  },
  hero: {
    alignItems: 'center',
    gap: space[1],
  },
  heroValue: {
    fontSize: 56,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 2.8,
    color: 'rgba(244,244,245,0.5)',
    textTransform: 'uppercase',
  },
  satellite: {
    fontSize: fontSize.sm,
    lineHeight: 22,
    color: 'rgba(244,244,245,0.72)',
    textAlign: 'center',
  },
  footnotes: {
    gap: space[2],
    marginTop: space[8],
    width: '100%',
    maxWidth: 360,
  },
  footnote: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    lineHeight: 20,
    textAlign: 'center',
  },
})
