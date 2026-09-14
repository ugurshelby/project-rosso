import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapBigText } from './recap-big-text'
import { RecapImage } from './recap-image'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, radius, space } from '@/theme/tokens'

export interface RecapRankRowProps {
  rank: number
  imageUrl: string | null
  title: string
  subtitle?: string | null
  plays: number
  shape?: 'circle' | 'square'
  animateDelay?: number
  animateFrom?: 'up' | 'down'
}

export function RecapRankRow({
  rank,
  imageUrl,
  title,
  subtitle,
  plays,
  shape = 'square',
  animateDelay = 0,
  animateFrom = 'down',
}: RecapRankRowProps) {
  const reduced = usePrefersReducedMotion()

  if (reduced) {
    return (
      <RankRowContent
        rank={rank}
        imageUrl={imageUrl}
        title={title}
        subtitle={subtitle}
        plays={plays}
        shape={shape}
      />
    )
  }

  return (
    <AnimatedRankRow
      rank={rank}
      imageUrl={imageUrl}
      title={title}
      subtitle={subtitle}
      plays={plays}
      shape={shape}
      delay={animateDelay}
      animateFrom={animateFrom}
    />
  )
}

function RankRowContent({
  rank,
  imageUrl,
  title,
  subtitle,
  plays,
  shape,
}: Omit<RecapRankRowProps, 'animateDelay' | 'animateFrom'>) {
  return (
    <View style={styles.row}>
      {imageUrl ? (
        <RecapImage uri={imageUrl} style={styles.bg} contentFit="cover" />
      ) : null}
      <LinearGradient
        colors={[
          'rgba(10,9,16,0.88)',
          'rgba(10,9,16,0.68)',
          'rgba(10,9,16,0.52)',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.thumb, shape === 'circle' ? styles.thumbCircle : styles.thumbSquare]}>
        <RecapImage uri={imageUrl} style={styles.thumbImg} contentFit="cover" />
      </View>

      <View style={styles.text}>
        <Text style={styles.rank}>{String(rank).padStart(2, '0')}</Text>
        <RecapBigText style={styles.title} lines={2} minScale={0.65}>
          {title}
        </RecapBigText>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <Text style={styles.plays}>{formatNumber(plays)} PLAYS</Text>
    </View>
  )
}

function AnimatedRankRow({
  rank,
  imageUrl,
  title,
  subtitle,
  plays,
  shape,
  delay,
  animateFrom,
}: RecapRankRowProps & { delay: number }) {
  const opacity = useMemo(() => new Animated.Value(0), [])
  const translateY = useMemo(
    () => new Animated.Value(animateFrom === 'up' ? 12 : -14),
    [animateFrom],
  )

  useEffect(() => {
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
  }, [delay, opacity, translateY])

  return (
    <Animated.View style={[styles.row, { opacity, transform: [{ translateY }] }]}>
      {imageUrl ? (
        <RecapImage uri={imageUrl} style={styles.bg} contentFit="cover" />
      ) : null}
      <LinearGradient
        colors={[
          'rgba(10,9,16,0.88)',
          'rgba(10,9,16,0.68)',
          'rgba(10,9,16,0.52)',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={[styles.thumb, shape === 'circle' ? styles.thumbCircle : styles.thumbSquare]}>
        <RecapImage uri={imageUrl} style={styles.thumbImg} contentFit="cover" />
      </View>

      <View style={styles.text}>
        <Text style={styles.rank}>{String(rank).padStart(2, '0')}</Text>
        <RecapBigText style={styles.title} lines={2} minScale={0.65}>
          {title}
        </RecapBigText>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <Text style={styles.plays}>{formatNumber(plays)} PLAYS</Text>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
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
    opacity: 0.42,
    transform: [{ scale: 1.12 }],
  },
  thumb: {
    width: 48,
    height: 48,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    zIndex: 2,
  },
  thumbCircle: {
    borderRadius: radius.full,
  },
  thumbSquare: {
    borderRadius: radius.md,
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
  subtitle: {
    fontSize: fontSize.sm,
    color: colors.textSecondary,
    marginTop: 2,
  },
  plays: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: 0.06,
    zIndex: 2,
    minWidth: 44,
    textAlign: 'right',
  },
})
