import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapObsession } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapMonthYear } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapObsessionCard({ data }: { data: RecapObsession }) {
  const reduced = usePrefersReducedMotion()
  const donem = formatRecapMonthYear(data.peak_window_start)
  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])
  const translateY = useMemo(() => new Animated.Value(reduced ? 0 : 14), [reduced])

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, stiffness: 380, damping: 34, useNativeDriver: true }),
    ]).start()
  }, [reduced, opacity, translateY])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Animated.View style={[styles.content, { opacity, transform: [{ translateY }] }]}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>THE SONG YOU LOCKED ONTO</Text>

          <View style={styles.coverWrap}>
            {data.image_url ? (
              <Image
                source={{ uri: data.image_url }}
                style={styles.cover}
                contentFit="contain"
                cachePolicy="memory-disk"
                accessibilityLabel={`${data.title} cover`}
              />
            ) : (
              <View style={styles.coverFallback}>
                <Text style={styles.coverFallbackGlyph}>♪</Text>
              </View>
            )}
          </View>

          <RecapBigText style={styles.title}>{data.title}</RecapBigText>
          <Text style={styles.artist}>{data.artist}</Text>
        </View>

        <View style={styles.statsBand}>
          <StatCell value={formatNumber(data.peak_window_plays)} label="plays · in 30 days" />
          <StatCell value={formatNumber(data.plays)} label="total plays" />
          <StatCell value={data.hours.toFixed(1)} label="hours" />
          {donem ? <StatCell value={donem} label="peak month" wide /> : null}
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

function StatCell({
  value,
  label,
  wide,
}: {
  value: string
  label: string
  wide?: boolean
}) {
  return (
    <View style={[styles.statCell, wide && styles.statWide]}>
      <Text style={wide ? styles.statValueSm : styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label.toLocaleUpperCase('en-US')}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: space[4],
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    width: '100%',
    maxWidth: 320,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
  },
  coverWrap: {
    width: '68%',
    maxWidth: 220,
    aspectRatio: 1,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  coverFallbackGlyph: {
    fontSize: 40,
    color: colors.textTertiary,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  artist: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  statsBand: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[2],
    width: '100%',
    maxWidth: 340,
    padding: space[3],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  statCell: {
    width: '46%',
    alignItems: 'center',
    paddingVertical: space[2],
    gap: 2,
  },
  statWide: {
    width: '100%',
  },
  statValue: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.xl,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  statValueSm: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 8,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textTertiary,
    textAlign: 'center',
  },
})
