import React, { useEffect, useMemo } from 'react'
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapPeakDay } from '@/lib/recap-types'
import { cleanTrackTitle } from '@/lib/recap-clean-title'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapBigDate } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 7 — En Yoğun Gün/Ay (Busiest Day).
 *
 * 1. Üst bölüm: Tarih Archivo Black devasa, dinleme süresi Geist Mono ile rozet kapsülünde.
 * 2. Alt bölüm: Dağınık satırlar yerine tek bir şık Liquid Glass cam panel.
 * 3. Şarkı kapakları: Tam 1:1 kare (radius.md, 12px) ve 1px kenar ışığı.
 */
export function RecapPeakDayCard({ data }: { data: RecapPeakDay }) {
  const reduced = usePrefersReducedMotion()
  const tracks = data.tracks.slice(0, 3)

  return (
    <RecapCardFrame backgroundColor={colors.bg} glowColor={colors.accent}>
      <FadeIn reduced={reduced}>
        <View style={styles.content}>
          {/* 1. Üst Bölüm: Eyebrow + Archivo Black Tarih + Rozet Süre */}
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>{trUpper('busiest day')}</Text>
            <Text
              style={styles.datePart}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {formatRecapBigDate(data.day)}
            </Text>

            {/* Dinleme Süresi: Geist Mono Rozet Kapsülü */}
            <View style={styles.minutesBadge}>
              <View pointerEvents="none" style={styles.badgeSheen} />
              <Ionicons name="time-outline" size={14} color={colors.accentHover} />
              <Text style={styles.minutesValue}>
                {formatNumber(data.minutes)}
              </Text>
              <Text style={styles.minutesUnit}>MINUTES</Text>
            </View>
          </View>

          {/* 2. Alt Bölüm: Tek Bir Şık Liquid Glass Cam Panel */}
          <View style={styles.liquidGlassCard}>
            <View pointerEvents="none" style={styles.cardTopSheen} />
            <Text style={styles.listTitle}>{trUpper("that day's top 3")}</Text>

            <View style={styles.trackList}>
              {tracks.map((t, i) => (
                <View
                  key={`${t.title}-${i}`}
                  style={[
                    styles.row,
                    i < tracks.length - 1 && styles.rowDivider,
                  ]}
                >
                  {/* Sıra Numarası (Geist Mono tabular) */}
                  <Text style={styles.rank}>
                    {String(i + 1).padStart(2, '0')}
                  </Text>

                  {/* 1:1 Kare Kapak (radius.md, 12px) + 1px Kenar Işığı */}
                  <View style={styles.thumbWrapper}>
                    {t.image_url ? (
                      <RecapImage
                        uri={t.image_url}
                        style={styles.thumb}
                        contentFit="cover"
                      />
                    ) : (
                      <LinearGradient
                        colors={['#7C5CFF', '#3B82F6']}
                        style={styles.fallbackThumb}
                      >
                        <Ionicons name="musical-notes" size={18} color="#FFFFFF" />
                      </LinearGradient>
                    )}
                  </View>

                  <View style={styles.trackMeta}>
                    <Text style={styles.trackTitle} numberOfLines={1}>
                      {cleanTrackTitle(t.title)}
                    </Text>
                    {t.artist ? (
                      <Text style={styles.trackArtist} numberOfLines={1}>
                        {t.artist}
                      </Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          </View>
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
  const translateY = useMemo(() => new Animated.Value(12), [])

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
  fadeWrap: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: space[4],
    paddingVertical: space[4],
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[5],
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
  datePart: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    lineHeight: 46,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
    width: '100%',
  },
  minutesBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    backgroundColor: 'rgba(124, 92, 255, 0.16)',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(124, 92, 255, 0.35)',
    borderTopColor: 'rgba(255, 255, 255, 0.4)',
    paddingHorizontal: space[4],
    paddingVertical: space[1],
    marginTop: space[1],
    ...shadow.card,
    overflow: 'hidden',
    position: 'relative',
  },
  badgeSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
  minutesValue: {
    fontFamily: fontFamily.analytics,
    fontSize: 22,
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  minutesUnit: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.accentHover,
  },
  /* Tek Bir Şık Liquid Glass Cam Kart Paneli */
  liquidGlassCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: 'rgba(22, 20, 31, 0.72)',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    padding: space[3],
    ...shadow.card,
    overflow: 'hidden',
    position: 'relative',
  },
  cardTopSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  listTitle: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.6,
    color: colors.textTertiary,
    textAlign: 'center',
    marginBottom: space[2],
  },
  trackList: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[2],
    width: '100%',
  },
  rowDivider: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  rank: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 12,
    fontWeight: '700',
    color: colors.accentHover,
    fontVariant: ['tabular-nums'],
    width: 22,
  },
  /* 1:1 Kare Kapak (radius.md, 12px) + 1px Kenar Işığı */
  thumbWrapper: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    borderTopColor: 'rgba(255, 255, 255, 0.32)',
    backgroundColor: colors.surfaceHi,
    ...shadow.card,
  },
  thumb: {
    width: '100%',
    height: '100%',
  },
  fallbackThumb: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  trackTitle: {
    fontFamily: fontFamily.display,
    fontSize: 14,
    lineHeight: 18,
    color: colors.textPrimary,
  },
  trackArtist: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 11,
    color: colors.textSecondary,
  },
})
