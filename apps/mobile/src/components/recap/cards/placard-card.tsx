import React, { useEffect, useMemo } from 'react'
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
import { trUpper } from '@/lib/tr-case'

/**
 * Kart 13 — Kapanış. YENİDEN BAŞTAN (2026-08-11).
 *
 * Efendim: "son ekranımız olan placard'da daha heroic ve the end
 * havasında olsun." Web karşılığıyla aynı fikir: kapak arka plana da
 * bulanık ambient olarak yayılıyor (`expo-image` `blurRadius` — RN'de
 * CSS `filter: blur()` yok), "KAYDA GEÇTİ" final jeneriği hissi verir.
 */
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
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={80}
          cachePolicy="memory-disk"
          alt=""
          accessible={false}
        />
      ) : null}
      <LinearGradient
        colors={['rgba(10,9,16,0.55)', colors.bgSunken, colors.bgSunken]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.center}>
        <Animated.View style={[styles.layout, { opacity, transform: [{ translateY }] }]}>
          <View style={styles.artStage}>
            {uri ? (
              <Image
                source={{ uri }}
                style={styles.art}
                contentFit="contain"
                cachePolicy="memory-disk"
                alt="Period cover art"
                accessibilityLabel="Period cover art"
              />
            ) : (
              <View style={styles.artFallback} />
            )}
          </View>

          <View style={styles.finale}>
            <Text style={styles.eyebrow}>
              ROSSO ANNUAL ARCHIVE · {data.volumeLabel}
            </Text>
            <RecapBigText style={styles.theEnd} minScale={0.6}>
              {trUpper('on the record')}
            </RecapBigText>
          </View>

          <View style={styles.meta}>
            <Text style={styles.metaItem}>
              {formatNumber(data.minutes)}
              <Text style={styles.metaLabel}> minutes</Text>
            </Text>
            <Text style={styles.metaDot}> · </Text>
            <Text style={styles.metaItem}>
              {formatNumber(data.tracks)}
              <Text style={styles.metaLabel}> songs</Text>
            </Text>
            <Text style={styles.metaDot}> · </Text>
            <Text style={styles.metaItem}>
              {formatNumber(data.artists)}
              <Text style={styles.metaLabel}> artists</Text>
            </Text>
          </View>
        </Animated.View>

        <Pressable
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Back to Recap archive"
          style={styles.cta}
        >
          <Text style={styles.ctaText}>BACK TO ARCHIVE</Text>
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
    gap: space[8],
    width: '100%',
    maxWidth: 340,
  },
  artStage: {
    width: '58%',
    maxWidth: 190,
    aspectRatio: 1,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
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
  finale: {
    alignItems: 'center',
    gap: space[3],
    width: '100%',
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.6,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  /* ⚠ "KAYDA GEÇTİ" 11 karakter. RN'de `clamp()` yok — `RecapBigText`
     (adjustsFontSizeToFit + minimumFontScale) 360px dar ekranda otomatik
     küçültür (mobil design.md §19.6: sabit fontSize ≥28 dar ekranda
     zorunlu koruma). */
  theEnd: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: space[1],
  },
  metaItem: {
    fontSize: fontSize.xs,
    fontWeight: '600',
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
