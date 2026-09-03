import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapDiscovery } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapMonthLabel } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapDiscoveryCard({ data }: { data: RecapDiscovery }) {
  const reduced = usePrefersReducedMotion()
  const ay = formatRecapMonthLabel(data.month_start)
  const { width } = useWindowDimensions()
  const sampleSize = Math.min(Math.floor((width - space[5] * 2 - space[4]) / 2), 140)

  return (
    <RecapCardFrame backgroundColor={colors.bg}>
      <RecapCardGlow />
      <FadeIn reduced={reduced}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>{trUpper('month you discovered the most')}</Text>
            <RecapBigText style={styles.month} minScale={0.55}>
              {ay}
            </RecapBigText>

            <View style={styles.stats}>
              <View style={styles.stat}>
                <RecapBigText style={styles.statValue}>{formatNumber(data.new_artists)}</RecapBigText>
                <Text style={styles.statLabel}>{trUpper('new artists')}</Text>
              </View>
              <View style={styles.stat}>
                <RecapBigText style={styles.statValueSub}>{formatNumber(data.new_tracks)}</RecapBigText>
                <Text style={styles.statLabel}>{trUpper('new songs')}</Text>
              </View>
            </View>
          </View>

          {(data.top_track || data.top_artist) ? (
            <View style={styles.samples}>
              {data.top_track ? (
                <DiscoverySample
                  label="song you discovered"
                  name={data.top_track.title}
                  uri={data.top_track.image_url}
                  size={sampleSize}
                />
              ) : null}
              {data.top_artist ? (
                <DiscoverySample
                  label="artist you discovered"
                  name={data.top_artist.name}
                  uri={data.top_artist.image_url}
                  size={sampleSize}
                />
              ) : null}
            </View>
          ) : null}
        </View>
      </FadeIn>
    </RecapCardFrame>
  )
}

function DiscoverySample({
  label,
  name,
  uri,
  size,
}: {
  label: string
  name: string
  uri: string | null
  size: number
}) {
  return (
    <View style={[styles.sample, { width: size }]}>
      <View style={[styles.square, { width: size, height: size }]}>
        {uri ? (
          <RecapImage uri={uri} style={styles.squareImg} contentFit="contain" />
        ) : (
          <View style={styles.squareFallback}>
            <Ionicons name="musical-notes" size={18} color={colors.textTertiary} />
          </View>
        )}
      </View>
      <Text style={styles.sampleLabel}>{trUpper(label)}</Text>
      <RecapBigText style={styles.sampleName} lines={2} minScale={0.7}>
        {name}
      </RecapBigText>
    </View>
  )
}

function FadeIn({
  children,
  reduced,
}: {
  children: React.ReactNode
  reduced: boolean
}) {
  if (reduced) return <View style={styles.fadeWrap}>{children}</View>
  return <FadeInAnimated>{children}</FadeInAnimated>
}

function FadeInAnimated({ children }: { children: React.ReactNode }) {
  const opacity = useMemo(() => new Animated.Value(0), [])
  const translateY = useMemo(() => new Animated.Value(14), [])

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: 0,
        stiffness: 380,
        damping: 34,
        useNativeDriver: true,
      }),
    ]).start()
  }, [opacity, translateY])

  return (
    <Animated.View style={[styles.fadeWrap, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  fadeWrap: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: space[5],
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[6],
  },
  hero: {
    alignItems: 'center',
    gap: space[4],
    width: '100%',
    maxWidth: 360,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.6,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  month: {
    fontFamily: fontFamily.display,
    fontSize: 42,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
    width: '100%',
  },
  stats: {
    alignItems: 'center',
    gap: space[3],
    width: '100%',
  },
  stat: {
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  statValueSub: {
    fontFamily: fontFamily.display,
    fontSize: 26,
    fontWeight: '800',
    color: colors.textSecondary,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.4,
    color: 'rgba(255,255,255,0.45)',
    textAlign: 'center',
  },
  samples: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: space[4],
    width: '100%',
    maxWidth: 320,
  },
  sample: {
    alignItems: 'center',
    gap: space[2],
    flex: 1,
    maxWidth: 140,
  },
  square: {
    backgroundColor: colors.surface,
    borderRadius: 2,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  squareImg: {
    width: '100%',
    height: '100%',
  },
  squareFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleLabel: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  sampleName: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textPrimary,
    textAlign: 'center',
  },
})
