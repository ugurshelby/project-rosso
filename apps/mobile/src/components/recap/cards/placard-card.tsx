import React, { useEffect, useRef } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapPlacard } from '@/lib/recap-types'
import { recapCoverArtUri, type RecapCoverArtId } from '@/lib/recap-cover'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { getWebBase } from '@/lib/web-base'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapPlacardCard({
  data,
  onClose,
}: {
  data: RecapPlacard
  onClose: () => void
}) {
  const reduced = usePrefersReducedMotion()
  const webBase = getWebBase()
  const uri = webBase ? recapCoverArtUri(data.coverArtId as RecapCoverArtId, webBase) : null
  const translateY = useRef(new Animated.Value(reduced ? 0 : 20)).current
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, stiffness: 120, damping: 20, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start()
  }, [reduced, translateY, opacity])

  return (
    <RecapCardFrame backgroundColor="#050506" style={recapCardChrome.pad}>
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          alt=""
          accessible={false}
        />
      ) : null}
      <LinearGradient
        colors={['rgba(0,0,0,0.5)', 'rgba(0,0,0,0.85)']}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.center}>
        <Animated.View style={[styles.placard, { opacity, transform: [{ translateY }] }]}>
          <Text style={styles.eyebrow}>
            ROSSO ANNUAL ARCHIVE · {data.volumeLabel}
          </Text>
          <RecapBigText style={styles.name}>{data.displayName}</RecapBigText>
          <Text style={styles.minutes}>
            {formatNumber(data.minutes)}
            <Text style={styles.minutesUnit}> DAKİKA</Text>
          </Text>
        </Animated.View>

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Recap arşivine dön"
          style={styles.cta}
        >
          <Text style={styles.ctaText}>RECAP ARŞİVİNE DÖN</Text>
        </Pressable>
      </View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placard: {
    backgroundColor: 'rgba(16, 14, 31, 0.72)',
    borderRadius: 2,
    paddingVertical: space[8],
    paddingHorizontal: space[6],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
    maxWidth: '92%',
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    textAlign: 'center',
    marginBottom: space[3],
  },
  name: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.5,
  },
  minutes: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: space[3],
  },
  minutesUnit: {
    fontSize: fontSize.xs,
    color: colors.textTertiary,
  },
  cta: {
    marginTop: space[8],
    minHeight: 44,
    paddingHorizontal: space[4],
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.14,
    color: colors.accentHover,
  },
})
