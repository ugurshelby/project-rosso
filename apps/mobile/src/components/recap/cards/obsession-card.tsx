import React, { useEffect, useMemo } from 'react'
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { Image } from 'expo-image'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { RecapCardFrame } from '../recap-card-frame'
import { ArtworkAtmosphere } from '@/components/ui/cinematic'
import type { RecapObsession } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapMonthYear } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 8 — Saplanılan Şarkı (The Song You Locked Onto).
 *
 * 1. Şarkı kapağı: 1:1 tam kare (radius.lg), etrafında 1px kenar/iç ışığı ve belirgin negatif gölge.
 * 2. Arka plan: Kapağın baskın rengi radyal bulanık bir atmosfer olarak yayılır (ArtworkAtmosphere).
 * 3. 4'lü istatistik paneli: BlurView destekli yarı saydam 2x2 bento cam panel (rgba(22, 20, 31, 0.65)).
 * 4. Çift padding kaldırıldı (recapCardChrome.pad yok).
 */
export function RecapObsessionCard({ data }: { data: RecapObsession }) {
  const reduced = usePrefersReducedMotion()
  const { width } = useWindowDimensions()
  const coverSize = Math.min(width * 0.44, 168)
  const donem = formatRecapMonthYear(data.peak_window_start)

  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])
  const translateY = useMemo(() => new Animated.Value(reduced ? 0 : 12), [reduced])

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, stiffness: 380, damping: 34, useNativeDriver: true }),
    ]).start()
  }, [reduced, opacity, translateY])

  return (
    <RecapCardFrame backgroundColor={colors.bg}>
      {/* 1. Kapağın baskın renginden türeyen ArtworkAtmosphere */}
      <ArtworkAtmosphere url={data.image_url} height={420} />

      <Animated.View style={[styles.content, { opacity, transform: [{ translateY }] }]}>
        {/* Üst: Eyebrow + 1:1 Kare Kapak + Parça Kimliği */}
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>
            {trUpper('the song you locked onto')}
          </Text>

          {/* 1:1 Tam Kare (radius.lg, 16px) + 1px Işık Çizgisi + Negatif Derinlik Gölgesi */}
          <View style={[styles.coverContainer, { width: coverSize, height: coverSize }]}>
            <View pointerEvents="none" style={styles.coverHighlight} />
            {data.image_url ? (
              <Image
                source={{ uri: data.image_url }}
                style={styles.cover}
                contentFit="cover"
                cachePolicy="memory-disk"
                accessibilityLabel={`${data.title} cover`}
              />
            ) : (
              <LinearGradient
                colors={['#7C5CFF', '#4338CA']}
                style={styles.coverFallback}
              >
                <Ionicons name="disc" size={48} color="#FFFFFF" />
              </LinearGradient>
            )}
          </View>

          <View style={styles.identity}>
            <Text
              style={styles.title}
              numberOfLines={2}
              adjustsFontSizeToFit
            >
              {data.title}
            </Text>
            <Text style={styles.artist} numberOfLines={1}>
              {data.artist}
            </Text>
          </View>
        </View>

        {/* Alt: 2x2 Bento Glass Panel (BlurView destekli yarı saydam cam yapı) */}
        <View style={styles.bentoCard}>
          <View pointerEvents="none" style={styles.bentoTopSheen} />
          <View style={styles.bentoGrid}>
            <View style={styles.bentoCell}>
              <Text style={styles.statValue}>
                {formatNumber(data.peak_window_plays)}
              </Text>
              <Text style={styles.statLabel}>PLAYS · IN 30 DAYS</Text>
            </View>

            <View style={[styles.bentoCell, styles.bentoCellRight]}>
              <Text style={styles.statValue}>
                {formatNumber(data.plays)}
              </Text>
              <Text style={styles.statLabel}>TOTAL PLAYS</Text>
            </View>

            <View style={[styles.bentoCell, styles.bentoCellBottom]}>
              <Text style={styles.statValue}>
                {data.hours.toFixed(1)}
              </Text>
              <Text style={styles.statLabel}>HOURS LOCKED</Text>
            </View>

            <View style={[styles.bentoCell, styles.bentoCellRight, styles.bentoCellBottom]}>
              <Text
                style={styles.statValueDonem}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {donem ?? 'PEAK'}
              </Text>
              <Text style={styles.statLabel}>PEAK MONTH</Text>
            </View>
          </View>
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
  hero: {
    alignItems: 'center',
    gap: space[2],
    width: '100%',
    maxWidth: 320,
  },
  eyebrow: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  /* 1:1 Tam Kare (radius.lg, 16px) + Belirgin Negatif Derinlik Gölgesi */
  coverContainer: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderTopColor: 'rgba(255, 255, 255, 0.35)',
    backgroundColor: colors.surface,
    shadowColor: '#000000',
    shadowOpacity: 0.68,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 14 },
    elevation: 12,
    marginVertical: space[1],
  },
  coverHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    zIndex: 2,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identity: {
    alignItems: 'center',
    gap: 2,
    width: '100%',
    marginTop: space[1],
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 22,
    lineHeight: 26,
    color: colors.textPrimary,
    textAlign: 'center',
    letterSpacing: -0.5,
    maxWidth: '100%',
  },
  artist: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  /* 2x2 Bento Glass Panel (rgba(22, 20, 31, 0.65)) */
  bentoCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: 'rgba(22, 20, 31, 0.68)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    padding: space[2],
    ...shadow.card,
    overflow: 'hidden',
    position: 'relative',
  },
  bentoTopSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    width: '100%',
  },
  bentoCell: {
    width: '50%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: space[2],
    paddingHorizontal: space[2],
    gap: 2,
  },
  bentoCellRight: {
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: 'rgba(255, 255, 255, 0.08)',
  },
  bentoCellBottom: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  statValue: {
    fontFamily: fontFamily.analytics,
    fontSize: 26,
    lineHeight: 28,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  statValueDonem: {
    fontFamily: fontFamily.analytics,
    fontSize: 20,
    lineHeight: 24,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  statLabel: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.1,
    color: colors.textTertiary,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
})
