import React, { useEffect, useMemo, useState } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import type { RecapManifestoEnriched } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'

/**
 * Kart 2 — sinematik manifesto poster (H-FAZ 1 rev 2, web parite).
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

  return (
    <RecapCardFrame>
      <RecapCardGlow />
      <View style={styles.content}>
        <View style={styles.poster}>
          {eyebrow ? (
            <View style={styles.eyebrowRow}>
              <View style={styles.eyebrowRule} />
              <Text style={styles.eyebrow}>{eyebrow}</Text>
              <View style={styles.eyebrowRule} />
            </View>
          ) : null}

          <View style={styles.heroStack}>
            <View style={styles.hero}>
              <AnimatedMinutes value={data.minutes} reduced={reduced} />
              <Text style={styles.heroUnit}>dakika</Text>
            </View>
            <View style={styles.heroHorizon} />
          </View>

          <FadeIn delay={200} reduced={reduced}>
            <View style={styles.satelliteStrip}>
              <View style={styles.satelliteCell}>
                <Text style={styles.satelliteValue}>{formatNumber(data.tracks)}</Text>
                <Text style={styles.satelliteLabel}>şarkı</Text>
              </View>
              <View style={styles.satelliteCell}>
                <Text style={styles.satelliteValue}>{formatNumber(data.artists)}</Text>
                <Text style={styles.satelliteLabel}>sanatçı</Text>
              </View>
              {data.dominant_genre ? (
                <View style={styles.satelliteCell}>
                  <Text style={styles.satelliteValueGenre}>
                    {data.dominant_genre.toLocaleLowerCase('tr-TR')}
                  </Text>
                  <Text style={styles.satelliteLabel}>baskın tür</Text>
                </View>
              ) : null}
            </View>
          </FadeIn>
        </View>

        {(data.car_sessions || data.genre_count || data.new_artists || data.listening_age) ? (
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
            {/* A13.8 — web ile aynı metin (parite). Algoritmik yorum YOK. */}
            {data.listening_age ? (
              <FadeIn delay={400} reduced={reduced}>
                <Text style={styles.footnote}>
                  {`Müzik yaşın ${formatNumber(data.listening_age)} — bu şarkıları çıktıkları dönemde senin yaşındayken dinleyen biri bugün ${formatNumber(data.listening_age)} yaşında olurdu.`}
                </Text>
              </FadeIn>
            ) : null}
          </View>
        ) : null}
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
    return () => animated.removeListener(id)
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
    paddingHorizontal: space[5],
    paddingTop: space[16],
    paddingBottom: space[20],
    alignItems: 'center',
    justifyContent: 'center',
  },
  poster: {
    alignItems: 'center',
    gap: space[5],
    width: '100%',
    maxWidth: 360,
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
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  eyebrow: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 2.4,
    color: 'rgba(244,244,245,0.5)',
    textTransform: 'uppercase',
  },
  heroStack: {
    alignItems: 'center',
    width: '100%',
  },
  hero: {
    alignItems: 'center',
    gap: space[1],
  },
  heroValue: {
    fontSize: 60,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -2.5,
    fontVariant: ['tabular-nums'],
  },
  heroUnit: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 3,
    color: 'rgba(244,244,245,0.42)',
    textTransform: 'uppercase',
  },
  heroHorizon: {
    width: 72,
    height: 2,
    marginTop: space[4],
    backgroundColor: 'rgba(255,255,255,0.55)',
    shadowColor: '#fff',
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  satelliteStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[4],
    width: '100%',
    paddingVertical: space[3],
    paddingHorizontal: space[4],
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  satelliteCell: {
    alignItems: 'center',
    minWidth: 72,
    gap: 2,
  },
  satelliteValue: {
    fontSize: fontSize.lg,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  satelliteValueGenre: {
    fontSize: fontSize.base,
    fontWeight: '700',
    color: 'rgba(244,244,245,0.9)',
  },
  satelliteLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.6,
    color: 'rgba(244,244,245,0.38)',
    textTransform: 'uppercase',
  },
  footnotes: {
    gap: space[2],
    marginTop: space[6],
    width: '100%',
    maxWidth: 360,
    paddingLeft: space[4],
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.14)',
  },
  footnote: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    lineHeight: 20,
    textAlign: 'left',
  },
})
