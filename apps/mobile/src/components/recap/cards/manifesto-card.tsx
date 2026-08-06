import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import type { RecapManifestoEnriched } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'

/**
 * Kart 2 — manifesto poster: zikzak satırlar, dipnotlar (web manifesto-card).
 */
export function RecapManifestoCard({ data }: { data: RecapManifestoEnriched }) {
  const reduced = usePrefersReducedMotion()

  const lines: Array<[string, string]> = [
    [formatNumber(data.minutes), 'DAKİKA'],
    [formatNumber(data.tracks), 'ŞARKI'],
    [formatNumber(data.artists), 'SANATÇI'],
  ]
  if (data.dominant_genre) {
    lines.push([data.dominant_genre.toLocaleUpperCase('tr-TR'), 'BASKIN TÜR'])
  }

  return (
    <RecapCardFrame>
      <RecapCardGlow />
      <View style={styles.content}>
        <View style={styles.lines}>
          {lines.map(([value, unit], i) => (
            <ManifestoLine
              key={unit}
              value={value}
              unit={unit}
              alignRight={i % 2 === 1}
              delay={i * 60}
              reduced={reduced}
            />
          ))}
        </View>

        <View style={styles.footnotes}>
          {data.car_sessions ? (
            <Footnote reduced={reduced} delay={lines.length * 60}>
              {`Bunun ${formatNumber(Math.round(data.car_hours ?? 0))} saatini arabada dinledin.`}
            </Footnote>
          ) : null}
          {data.genre_count ? (
            <Footnote reduced={reduced} delay={lines.length * 60 + 50}>
              {`${formatNumber(data.genre_count)} farklı tür arasında dolaştın.`}
            </Footnote>
          ) : null}
          {data.new_artists ? (
            <Footnote reduced={reduced} delay={lines.length * 60 + 100}>
              {`${formatNumber(data.new_artists)} sanatçıyla ilk kez tanıştın.`}
            </Footnote>
          ) : null}
        </View>
      </View>
    </RecapCardFrame>
  )
}

function ManifestoLine({
  value,
  unit,
  alignRight,
  delay,
  reduced,
}: {
  value: string
  unit: string
  alignRight: boolean
  delay: number
  reduced: boolean
}) {
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current
  const translateY = useRef(new Animated.Value(reduced ? 0 : 18)).current

  useEffect(() => {
    if (reduced) return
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
  }, [reduced, delay, opacity, translateY])

  return (
    <Animated.View
      style={[
        styles.line,
        alignRight ? styles.lineRight : styles.lineLeft,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.unit}>{unit}</Text>
    </Animated.View>
  )
}

function Footnote({
  children,
  reduced,
  delay,
}: {
  children: string
  reduced: boolean
  delay: number
}) {
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 300, delay, useNativeDriver: true }).start()
  }, [reduced, delay, opacity])

  return (
    <Animated.Text style={[styles.footnote, { opacity }]}>
      {children}
    </Animated.Text>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    paddingHorizontal: space[5],
    paddingTop: space[16],
    paddingBottom: space[20],
  },
  lines: {
    flex: 1,
    justifyContent: 'space-between',
    gap: space[4],
  },
  line: {
    maxWidth: '88%',
  },
  lineLeft: { alignSelf: 'flex-start' },
  lineRight: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  value: {
    fontSize: 48,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -1.5,
  },
  unit: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.14,
    color: 'rgba(244,244,245,0.5)',
    marginTop: space[1],
  },
  footnotes: {
    gap: space[2],
    marginTop: space[6],
  },
  footnote: {
    fontSize: fontSize.sm,
    color: colors.textTertiary,
    lineHeight: 20,
  },
})
