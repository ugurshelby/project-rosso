import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapTrack } from '@/lib/recap-types'
import { cleanTrackTitle } from '@/lib/recap-clean-title'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'

/**
 * Kart 4 — bütünleşik şarkı listesi: kapak + metin + metrik (web top-tracks-card).
 */
export function RecapTopTracksCard({ tracks }: { tracks: RecapTrack[] }) {
  const reduced = usePrefersReducedMotion()
  const rows = tracks.slice(0, 5)

  return (
    <RecapCardFrame>
      <View style={styles.list}>
        {rows.map((track, i) => (
          <TrackRow key={`${track.title}-${i}`} track={track} rank={i + 1} delay={i * 45} reduced={reduced} />
        ))}
      </View>
    </RecapCardFrame>
  )
}

function TrackRow({
  track,
  rank,
  delay,
  reduced,
}: {
  track: RecapTrack
  rank: number
  delay: number
  reduced: boolean
}) {
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current
  const translateY = useRef(new Animated.Value(reduced ? 0 : -14)).current

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 260, delay, useNativeDriver: true }),
      Animated.spring(translateY, {
        toValue: 0,
        stiffness: 380,
        damping: 34,
        delay,
        useNativeDriver: true,
      }),
    ]).start()
  }, [reduced, delay, opacity, translateY])

  const title = cleanTrackTitle(track.title)

  return (
    <Animated.View style={[styles.row, { opacity, transform: [{ translateY }] }]}>
      {track.image_url ? (
        <RecapImage uri={track.image_url} style={styles.bg} contentFit="cover" />
      ) : null}
      <LinearGradient
        colors={['rgba(0,0,0,0.86)', 'rgba(0,0,0,0.62)', 'rgba(0,0,0,0.45)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.thumb}>
        <RecapImage uri={track.image_url} style={styles.thumbImg} contentFit="contain" />
      </View>

      <View style={styles.text}>
        <Text style={styles.rank}>{String(rank).padStart(2, '0')}</Text>
        <Text style={styles.title}>{title}</Text>
        {track.artist ? (
          <Text style={styles.artist} numberOfLines={2}>{track.artist}</Text>
        ) : null}
      </View>

      <Text style={styles.plays}>{formatNumber(track.plays)}</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    paddingTop: space[16],
    paddingBottom: space[20],
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[5],
    minHeight: 0,
    overflow: 'hidden',
  },
  bg: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.35,
    transform: [{ scale: 1.15 }],
  },
  thumb: {
    width: 48,
    height: 48,
    backgroundColor: '#131317',
    borderRadius: 2,
    overflow: 'hidden',
    zIndex: 2,
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  text: {
    flex: 1,
    minWidth: 0,
    zIndex: 2,
  },
  rank: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 2,
  },
  title: {
    fontSize: fontSize.base,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.2,
  },
  artist: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  plays: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.55)',
    letterSpacing: 0.06,
    zIndex: 2,
    minWidth: 44,
    textAlign: 'right',
  },
})
