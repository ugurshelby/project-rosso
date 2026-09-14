import React, { useEffect, useMemo } from 'react'
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapNumberOne } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { trUpper } from '@/lib/tr-case'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 })

/**
 * Kart 9 — Top 1 Sanatçı & Top 1 Şarkı (Podyum Ekranı).
 *
 * 1. Top 1 Sanatçı: Kesinlikle 1:1 TAM DAİRE (radius.full) + dairesel yumuşak taç ışıması (accent-glow).
 * 2. Top 1 Şarkı: Kesinlikle 1:1 KARE (radius.md, 12px) + kare gölge ve 1px kenar ışığı.
 * 3. Altın oranla hizalanmış iki blok, arada ince cam ışık hattı.
 * 4. Saat metrikleri Bebas Neue ile devasa ve okunaklı (adjustsFontSizeToFit).
 * 5. Çift padding kaldırıldı (recapCardChrome.pad yok).
 */
export function RecapNumberOneCard({ data }: { data: RecapNumberOne }) {
  const reduced = usePrefersReducedMotion()
  const showArtist =
    Boolean(data.artistName && data.artistHours !== null && data.artistHours > 0)
  const showTrack =
    Boolean(data.trackTitle && data.trackHours !== null && data.trackHours > 0)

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
    <RecapCardFrame backgroundColor={colors.bg} glowColor={colors.accent}>
      <Animated.View style={[styles.content, { opacity, transform: [{ translateY }] }]}>
        <Text style={styles.eyebrow}>
          {trUpper('time with your #1')}
        </Text>

        <View style={styles.podium}>
          {/* 1. ÜST YARI: Top 1 Sanatçı (1:1 TAM DAİRE + Taç Işıması) */}
          {showArtist ? (
            <View style={styles.podiumBlock}>
              <View style={styles.artistCrownWrap}>
                {/* Dairesel yumuşak taç ışıması (accent-glow) */}
                <View style={styles.crownGlow} pointerEvents="none" />
                <View style={styles.avatarCircle}>
                  {data.artistImageUrl ? (
                    <RecapImage
                      uri={data.artistImageUrl}
                      style={styles.avatarImg}
                      contentFit="cover"
                    />
                  ) : (
                    <LinearGradient
                      colors={['#7C5CFF', '#9D84FF']}
                      style={styles.avatarFallback}
                    >
                      <Ionicons name="person" size={36} color="#FFFFFF" />
                    </LinearGradient>
                  )}
                </View>
              </View>

              {/* Devasa Bebas Neue Saat */}
              <Text
                style={styles.hoursLarge}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {nf.format(data.artistHours!)}
              </Text>
              <Text style={styles.unitBadge}>HOURS · #1 ARTIST</Text>
              <Text style={styles.artistName} numberOfLines={1}>
                {data.artistName}
              </Text>
            </View>
          ) : null}

          {/* İki blok arasında altın oran cam ışık hattı */}
          {showArtist && showTrack ? (
            <View style={styles.divider}>
              <LinearGradient
                colors={['transparent', 'rgba(255, 255, 255, 0.22)', 'transparent']}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={styles.dividerLine}
              />
            </View>
          ) : null}

          {/* 2. ALT YARI: Top 1 Şarkı (1:1 KARE + Kare Kart Gölgesi) */}
          {showTrack ? (
            <View style={[styles.podiumBlock, showArtist && styles.podiumBlockSecondary]}>
              <View style={styles.trackCoverWrap}>
                <View pointerEvents="none" style={styles.coverTopSheen} />
                {data.trackImageUrl ? (
                  <RecapImage
                    uri={data.trackImageUrl}
                    style={styles.coverImg}
                    contentFit="cover"
                  />
                ) : (
                  <LinearGradient
                    colors={['#4F46E5', '#7C5CFF']}
                    style={styles.avatarFallback}
                  >
                    <Ionicons name="musical-notes" size={32} color="#FFFFFF" />
                  </LinearGradient>
                )}
              </View>

              {/* Devasa Bebas Neue Saat */}
              <Text
                style={styles.hoursTrack}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {nf.format(data.trackHours!)}
              </Text>
              <Text style={styles.unitBadge}>HOURS · #1 TRACK</Text>
              <Text style={styles.trackTitle} numberOfLines={1}>
                {data.trackTitle}
              </Text>
              {data.trackArtist ? (
                <Text style={styles.trackArtist} numberOfLines={1}>
                  {data.trackArtist}
                </Text>
              ) : null}
            </View>
          ) : null}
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
    gap: space[3],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
  },
  eyebrow: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  podium: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 320,
    gap: space[2],
  },
  podiumBlock: {
    alignItems: 'center',
    width: '100%',
  },
  podiumBlockSecondary: {
    marginTop: space[1],
  },
  /* 1:1 TAM DAİRE (radius.full) ve Taç Işıması (accent-glow) */
  artistCrownWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[1],
  },
  crownGlow: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    opacity: 0.38,
    shadowColor: colors.accent,
    shadowOpacity: 0.85,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  avatarCircle: {
    width: 76,
    height: 76,
    borderRadius: radius.full,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    backgroundColor: colors.surfaceHi,
    ...shadow.card,
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  /* 1:1 KARE (radius.md, 12px) ve Kare Kart Gölgesi */
  trackCoverWrap: {
    width: 64,
    height: 64,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    borderTopColor: 'rgba(255, 255, 255, 0.35)',
    backgroundColor: colors.surfaceHi,
    shadowColor: '#000000',
    shadowOpacity: 0.65,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
    marginBottom: space[1],
    position: 'relative',
  },
  coverTopSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
    zIndex: 2,
  },
  coverImg: {
    width: '100%',
    height: '100%',
  },
  /* Devasa Bebas Neue Saat Metrikleri */
  hoursLarge: {
    fontFamily: fontFamily.analytics,
    fontSize: 50,
    lineHeight: 52,
    color: colors.textPrimary,
    letterSpacing: 0.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(124, 92, 255, 0.55)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 18,
  },
  hoursTrack: {
    fontFamily: fontFamily.analytics,
    fontSize: 42,
    lineHeight: 44,
    color: colors.textPrimary,
    letterSpacing: 0.5,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(124, 92, 255, 0.45)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 14,
  },
  unitBadge: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.5,
    color: colors.textTertiary,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  artistName: {
    fontFamily: fontFamily.display,
    fontSize: 18,
    lineHeight: 22,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: 2,
  },
  trackTitle: {
    fontFamily: fontFamily.display,
    fontSize: 16,
    lineHeight: 20,
    color: colors.textPrimary,
    textAlign: 'center',
    marginTop: 2,
  },
  trackArtist: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  divider: {
    width: 140,
    height: 1,
    marginVertical: space[1],
  },
  dividerLine: {
    width: '100%',
    height: 1,
  },
})
