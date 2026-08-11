import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapNumberOne } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const nf = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })

export function RecapNumberOneCard({ data }: { data: RecapNumberOne }) {
  const reduced = usePrefersReducedMotion()
  const showArtist =
    data.artistName && data.artistHours !== null && data.artistHours > 0
  const showTrack =
    data.trackTitle && data.trackHours !== null && data.trackHours > 0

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
        <Text style={styles.eyebrow}>#1&apos;E AYIRDIĞIN SÜRE</Text>

        {showArtist ? (
          <View style={styles.block}>
            <RecapImage uri={data.artistImageUrl} style={styles.avatar} contentFit="cover" />
            <RecapBigText style={styles.hours}>{nf.format(data.artistHours!)}</RecapBigText>
            <Text style={styles.unit}>SAAT · SANATÇI</Text>
            <RecapBigText style={styles.name}>{data.artistName}</RecapBigText>
          </View>
        ) : null}

        {showTrack ? (
          <View style={[styles.block, showArtist && styles.blockSecondary]}>
            <RecapImage
              uri={data.trackImageUrl}
              style={showArtist ? styles.coverSm : styles.cover}
              contentFit="cover"
            />
            <RecapBigText style={showArtist ? styles.hoursSm : styles.hours}>
              {nf.format(data.trackHours!)}
            </RecapBigText>
            <Text style={styles.unit}>SAAT · ŞARKI</Text>
            <RecapBigText style={styles.name}>{data.trackTitle}</RecapBigText>
            {data.trackArtist ? <Text style={styles.subname}>{data.trackArtist}</Text> : null}
          </View>
        ) : null}
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[6],
    paddingVertical: space[4],
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  block: {
    alignItems: 'center',
    gap: space[1],
    width: '100%',
    maxWidth: 300,
  },
  blockSecondary: {
    paddingTop: space[5],
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    maxWidth: 260,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surfaceHi,
    marginBottom: space[2],
  },
  cover: {
    width: 64,
    height: 64,
    borderRadius: 4,
    backgroundColor: colors.surfaceHi,
    marginBottom: space[2],
  },
  coverSm: {
    width: 48,
    height: 48,
    borderRadius: 4,
    backgroundColor: colors.surfaceHi,
    marginBottom: space[2],
  },
  hours: {
    fontFamily: fontFamily.display,
    fontSize: 52,
    color: colors.textPrimary,
    letterSpacing: -2,
    textAlign: 'center',
  },
  hoursSm: {
    fontFamily: fontFamily.display,
    fontSize: 34,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
  },
  unit: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  name: {
    fontFamily: fontFamily.display,
    fontSize: fontSize['2xl'],
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: space[2],
  },
  subname: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    textAlign: 'center',
  },
})
