import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapArtist } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'

/**
 * Kart 3 — sanatçı poster listesi, 1:1 contain, #1 vurgusu.
 */
export function RecapTopArtistsCard({ artists }: { artists: RecapArtist[] }) {
  const reduced = usePrefersReducedMotion()
  const rows = artists.slice(0, 5)

  return (
    <RecapCardFrame backgroundColor="#08080a" style={styles.framePad}>
      {rows.map((artist, i) => (
        <ArtistRow
          key={`${artist.name}-${i}`}
          artist={artist}
          rank={i + 1}
          isFirst={i === 0}
          showDivider={i > 0}
          delay={i * 50}
          reduced={reduced}
        />
      ))}
    </RecapCardFrame>
  )
}

function ArtistRow({
  artist,
  rank,
  isFirst,
  showDivider,
  delay,
  reduced,
}: {
  artist: RecapArtist
  rank: number
  isFirst: boolean
  showDivider: boolean
  delay: number
  reduced: boolean
}) {
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current
  const translateY = useRef(new Animated.Value(reduced ? 0 : 12)).current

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

  return (
    <Animated.View
      style={[
        styles.row,
        showDivider && styles.rowDivider,
        { opacity, transform: [{ translateY }] },
      ]}
    >
      <View style={styles.thumb}>
        <RecapImage uri={artist.image_url} style={styles.thumbImg} contentFit="contain" />
      </View>
      <View style={styles.meta}>
        <Text style={styles.rank}>{String(rank).padStart(2, '0')}</Text>
        <Text
          style={[styles.name, isFirst && styles.nameHero]}
          numberOfLines={2}
          accessibilityRole="text"
        >
          {artist.name}
        </Text>
        <Text style={styles.plays}>
          {formatNumber(artist.plays)} ÇALMA
          {isFirst && artist.hours != null ? (
            <Text style={styles.hours}> · {artist.hours.toFixed(1)} SAAT</Text>
          ) : null}
        </Text>
      </View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  framePad: {
    paddingTop: space[16],
    paddingBottom: space[20],
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingHorizontal: space[5],
    minHeight: 0,
  },
  rowDivider: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  thumb: {
    width: 56,
    height: 56,
    backgroundColor: '#131317',
    borderRadius: 2,
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  rank: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: 'rgba(255,255,255,0.45)',
    marginBottom: 2,
  },
  name: {
    fontSize: fontSize.lg,
    fontWeight: '800',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  nameHero: {
    color: colors.accentHover,
  },
  plays: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.08,
    color: 'rgba(255,255,255,0.55)',
    marginTop: 2,
  },
  hours: {
    color: colors.textSecondary,
  },
})
