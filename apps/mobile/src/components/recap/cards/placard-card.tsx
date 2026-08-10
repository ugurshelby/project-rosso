import React, { useEffect, useMemo } from 'react'
import { Animated, Pressable, StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapPlacard } from '@/lib/recap-types'
import { recapCoverArtUri, type RecapCoverArtId } from '@/lib/recap-cover'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { getWebBase } from '@/lib/web-base'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'
import { trUpper } from '@/lib/tr-case'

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
  const translateY = useMemo(() => new Animated.Value(reduced ? 0 : 20), [reduced])
  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.spring(translateY, { toValue: 0, stiffness: 120, damping: 20, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start()
  }, [reduced, translateY, opacity])

  return (
    <RecapCardFrame backgroundColor={colors.bgSunken} style={recapCardChrome.pad}>
      <View style={styles.center}>
        <Animated.View style={[styles.layout, { opacity, transform: [{ translateY }] }]}>
          <View style={styles.artStage}>
            {uri ? (
              <Image
                source={{ uri }}
                style={styles.art}
                contentFit="contain"
                cachePolicy="memory-disk"
                accessibilityLabel="Dönem kapak sanatı"
              />
            ) : (
              <View style={styles.artFallback} />
            )}
          </View>

          <View style={styles.copy}>
            <Text style={styles.eyebrow}>
              ROSSO ANNUAL ARCHIVE · {data.volumeLabel}
            </Text>
            <Text style={styles.minutes}>
              {formatNumber(data.minutes)}
              <Text style={styles.minutesUnit}> {trUpper('dakika')}</Text>
            </Text>
            <View style={styles.meta}>
              <Text style={styles.metaItem}>
                {formatNumber(data.tracks)}
                <Text style={styles.metaLabel}> şarkı</Text>
              </Text>
              <Text style={styles.metaDot}> · </Text>
              <Text style={styles.metaItem}>
                {formatNumber(data.artists)}
                <Text style={styles.metaLabel}> sanatçı</Text>
              </Text>
            </View>
          </View>
        </Animated.View>

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Recap arşivine dön"
          style={styles.cta}
        >
          <Text style={styles.ctaText}>ARŞİVE DÖN</Text>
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
    gap: space[6],
  },
  layout: {
    alignItems: 'center',
    gap: space[6],
    width: '100%',
    maxWidth: 340,
  },
  artStage: {
    width: '68%',
    maxWidth: 220,
    aspectRatio: 1,
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  art: {
    width: '100%',
    height: '100%',
  },
  artFallback: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  copy: {
    alignItems: 'center',
    gap: space[2],
    width: '100%',
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  minutes: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    fontWeight: '900',
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -1,
  },
  minutesUnit: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textTertiary,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: space[1],
  },
  metaItem: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.base,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  metaLabel: {
    fontFamily: undefined,
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: colors.textTertiary,
  },
  metaDot: {
    color: colors.textTertiary,
  },
  cta: {
    minHeight: 44,
    paddingHorizontal: space[5],
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  ctaText: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.14,
    color: colors.textSecondary,
  },
})
