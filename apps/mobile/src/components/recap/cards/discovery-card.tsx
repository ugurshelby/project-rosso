import React, { useEffect, useMemo } from 'react'
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapDiscovery } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapMonthLabel } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 5 — En Çok Keşif Ekranı (Discovery Hero).
 *
 * 1. Keşif ayı: Archivo Black ile devasa poster manşeti.
 * 2. Üst veri: 34 Artists / 103 Tracks kompakt, Geist Mono etiketler.
 * 3. Cam ayıraç: Üst veri ile alt kart arasında görsel bağ.
 * 4. 1:1 Kare kapak (radius.md, 12px) + arkasında dışarı taşan yumuşak ambient renk halesi.
 * 5. Sanatçı varsa 1:1 tam daire (radius.full).
 * 6. Gerçek kapak yoksa tür gradyanlı cover-fallback (asla gri placeholder yok).
 */
export function RecapDiscoveryCard({ data }: { data: RecapDiscovery }) {
  const reduced = usePrefersReducedMotion()
  const ay = formatRecapMonthLabel(data.month_start)
  const { width } = useWindowDimensions()
  const hasBoth = Boolean(data.top_track && data.top_artist)
  const sampleSize = hasBoth
    ? Math.min(Math.floor((width - space[5] * 2 - space[4]) / 2), 136)
    : Math.min(width * 0.46, 172)

  return (
    <RecapCardFrame backgroundColor={colors.bg} glowColor={colors.accent}>
      <FadeIn reduced={reduced}>
        <View style={styles.content}>
          {/* 1. Poster Başlığı & Ay */}
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>
              {trUpper('the month you discovered most')}
            </Text>
            <Text
              style={styles.month}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {ay}
            </Text>

            {/* Üst Metrikler: Bebas Neue sayılar + Geist Mono etiketler */}
            <View style={styles.statsRow}>
              <View style={styles.statChip}>
                <Text style={styles.statValue}>
                  {formatNumber(data.new_artists)}
                </Text>
                <Text style={styles.statLabel}>{trUpper('artists')}</Text>
              </View>
              <View style={styles.statDot} />
              <View style={styles.statChip}>
                <Text style={styles.statValue}>
                  {formatNumber(data.new_tracks)}
                </Text>
                <Text style={styles.statLabel}>{trUpper('songs')}</Text>
              </View>
            </View>
          </View>

          {/* 2. Hafif Cam Ayıraç (Visual Bridge) */}
          <View style={styles.dividerContainer}>
            <LinearGradient
              colors={[
                'transparent',
                'rgba(255, 255, 255, 0.28)',
                'transparent',
              ]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={styles.dividerLine}
            />
          </View>

          {/* 3. Keşif Kartı / Numuneleri */}
          {data.top_track || data.top_artist ? (
            <View style={[styles.samples, !hasBoth && styles.samplesSingle]}>
              {data.top_track ? (
                <View style={[styles.sample, { width: sampleSize }]}>
                  {/* Kapak arkasından taşan yumuşak ambient renk halesi */}
                  <View style={styles.haloGlow} pointerEvents="none" />
                  <View style={[styles.trackCoverWrap, { width: sampleSize, height: sampleSize }]}>
                    {data.top_track.image_url ? (
                      <RecapImage
                        uri={data.top_track.image_url}
                        style={styles.mediaImg}
                        contentFit="cover"
                      />
                    ) : (
                      /* Tür gradyanlı cover-fallback (asla gri placeholder yok) */
                      <LinearGradient
                        colors={['#7C5CFF', '#4F46E5']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.fallbackFill}
                      >
                        <Ionicons name="musical-notes" size={sampleSize * 0.32} color="#FFFFFF" />
                      </LinearGradient>
                    )}
                  </View>
                  <Text style={styles.sampleLabel}>
                    {trUpper('a track you discovered')}
                  </Text>
                  <Text
                    style={styles.sampleTitle}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                  >
                    {data.top_track.title}
                  </Text>
                  {data.top_track.artist ? (
                    <Text style={styles.sampleArtist} numberOfLines={1}>
                      {data.top_track.artist}
                    </Text>
                  ) : null}
                </View>
              ) : null}

              {data.top_artist ? (
                <View style={[styles.sample, { width: sampleSize }]}>
                  <View style={styles.artistHaloGlow} pointerEvents="none" />
                  {/* Sanatçı: 1:1 tam daire (radius.full) */}
                  <View style={[styles.artistAvatarWrap, { width: sampleSize, height: sampleSize }]}>
                    {data.top_artist.image_url ? (
                      <RecapImage
                        uri={data.top_artist.image_url}
                        style={styles.mediaImg}
                        contentFit="cover"
                      />
                    ) : (
                      <LinearGradient
                        colors={['#9D84FF', '#EC4899']}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 1 }}
                        style={styles.fallbackFill}
                      >
                        <Ionicons name="person" size={sampleSize * 0.32} color="#FFFFFF" />
                      </LinearGradient>
                    )}
                  </View>
                  <Text style={styles.sampleLabel}>
                    {trUpper('an artist you discovered')}
                  </Text>
                  <Text
                    style={styles.sampleTitle}
                    numberOfLines={2}
                    adjustsFontSizeToFit
                  >
                    {data.top_artist.name}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </FadeIn>
    </RecapCardFrame>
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
    paddingHorizontal: space[4],
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
  },
  hero: {
    alignItems: 'center',
    gap: space[2],
    width: '100%',
    maxWidth: 360,
  },
  eyebrow: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  month: {
    fontFamily: fontFamily.display,
    fontSize: 46,
    lineHeight: 52,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
    width: '100%',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    marginTop: space[1],
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space[1],
  },
  statValue: {
    fontFamily: fontFamily.analytics,
    fontSize: 26,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: colors.textTertiary,
    textTransform: 'uppercase',
  },
  statDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  dividerContainer: {
    width: '64%',
    maxWidth: 240,
    height: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: space[1],
  },
  dividerLine: {
    width: '100%',
    height: 1,
  },
  samples: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: space[4],
    width: '100%',
    maxWidth: 340,
  },
  samplesSingle: {
    maxWidth: 220,
  },
  sample: {
    alignItems: 'center',
    gap: space[1],
    position: 'relative',
  },
  /* 1:1 Kare Kapak (radius.md, 12px) */
  trackCoverWrap: {
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderTopColor: 'rgba(255, 255, 255, 0.3)',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  /* Sanatçı için 1:1 Tam Daire (radius.full) */
  artistAvatarWrap: {
    borderRadius: radius.full,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  mediaImg: {
    width: '100%',
    height: '100%',
  },
  haloGlow: {
    position: 'absolute',
    top: 6,
    left: 6,
    right: 6,
    bottom: 30,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    opacity: 0.38,
    shadowColor: colors.accent,
    shadowOpacity: 0.75,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  artistHaloGlow: {
    position: 'absolute',
    top: 6,
    left: 6,
    right: 6,
    bottom: 30,
    borderRadius: radius.full,
    backgroundColor: '#9D84FF',
    opacity: 0.38,
    shadowColor: '#9D84FF',
    shadowOpacity: 0.75,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  fallbackFill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleLabel: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.2,
    color: colors.textTertiary,
    textAlign: 'center',
    marginTop: space[2],
  },
  sampleTitle: {
    fontFamily: fontFamily.display,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textPrimary,
    textAlign: 'center',
    maxWidth: '100%',
  },
  sampleArtist: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    color: colors.textSecondary,
    textAlign: 'center',
  },
})
