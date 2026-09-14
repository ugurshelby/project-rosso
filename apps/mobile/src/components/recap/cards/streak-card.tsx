import React, { useEffect, useMemo } from 'react'
import {
  Animated,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import { RecapCardFrame } from '../recap-card-frame'
import type { RecapStreak } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapDayLabel } from '@/lib/recap-parse'
import { trUpper } from '@/lib/tr-case'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 6 — Streak / Kesintisiz Dinleme Ekranı (Canlı Alev Sistemi).
 *
 * - Statik daire ve nokta ızgarası kaldırıldı.
 * - Apple Fitness / Duolingo ritminde taktil sıcak turuncu-mor ışıltılı Canlı Alev Rozeti.
 * - Devasa parıldayan "122" Bebas Neue rakamı.
 * - 2.4s yay döngüsü ile canlı nabız nefesi (scale: 1.0 -> 1.04).
 */
export function RecapStreakCard({ data }: { data: RecapStreak }) {
  const reduced = usePrefersReducedMotion()
  const { width } = useWindowDimensions()
  const heroFontSize = Math.min(width * 0.44, 156)

  // 2.4s canlı nabız nefes animasyonu (scale: 1.0 -> 1.04)
  const pulse = useMemo(() => new Animated.Value(1), [])
  const flameGlow = useMemo(() => new Animated.Value(reduced ? 0.6 : 0.4), [reduced])

  useEffect(() => {
    if (reduced) return

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.04,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1.0,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    )

    const glowLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(flameGlow, {
          toValue: 0.85,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(flameGlow, {
          toValue: 0.4,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    )

    pulseLoop.start()
    glowLoop.start()

    return () => {
      pulseLoop.stop()
      glowLoop.stop()
    }
  }, [reduced, pulse, flameGlow])

  return (
    <RecapCardFrame backgroundColor={colors.bg} glowColor="#FF7A2F">
      <View style={styles.content}>
        {/* Üst Eyebrow */}
        <Text style={styles.eyebrow}>
          {trUpper('the unbroken chain')}
        </Text>

        {/* Merkez: Canlı Alev Rozeti + Devasa Rakam + Nefes Animasyonu */}
        <Animated.View
          style={[
            styles.heroBlock,
            { transform: [{ scale: pulse }] },
          ]}
        >
          {/* Canlı Alev Rozeti (Apple Fitness / Duolingo ritmi) */}
          <View style={styles.flameContainer}>
            <Animated.View
              style={[
                styles.flameHalo,
                { opacity: flameGlow },
              ]}
              pointerEvents="none"
            />
            <LinearGradient
              colors={['rgba(255, 122, 46, 0.28)', 'rgba(124, 92, 255, 0.22)']}
              start={{ x: 0.2, y: 0 }}
              end={{ x: 0.8, y: 1 }}
              style={styles.flameBadge}
            >
              <View pointerEvents="none" style={styles.flameBadgeSheen} />
              <Ionicons name="flame" size={50} color="#FF7A2F" />
            </LinearGradient>
          </View>

          {/* Bebas Neue Devasa Işıldayan Sayı */}
          <Text
            style={[styles.number, { fontSize: heroFontSize, lineHeight: heroFontSize * 0.94 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
          >
            {data.days}
          </Text>

          <Text style={styles.label}>
            {trUpper('days without a break')}
          </Text>
        </Animated.View>

        {/* Alt: Şık Cam Rozet Kapsülü içinde Tarih Aralığı */}
        <View style={styles.rangePill}>
          <View pointerEvents="none" style={styles.rangePillSheen} />
          <Text style={styles.range}>
            {`${formatRecapDayLabel(data.start)} — ${formatRecapDayLabel(data.end)}`}
          </Text>
        </View>
      </View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[4],
    paddingHorizontal: space[5],
  },
  eyebrow: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  heroBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  flameContainer: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[2],
  },
  flameHalo: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: radius.full,
    backgroundColor: '#FF7A2F',
    shadowColor: '#FF7A2F',
    shadowOpacity: 0.85,
    shadowRadius: 36,
    shadowOffset: { width: 0, height: 0 },
    elevation: 12,
  },
  flameBadge: {
    width: 80,
    height: 80,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 157, 77, 0.45)',
    borderTopColor: 'rgba(255, 255, 255, 0.65)',
    ...shadow.card,
    overflow: 'hidden',
  },
  flameBadgeSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
  },
  number: {
    fontFamily: fontFamily.analytics,
    color: colors.textPrimary,
    letterSpacing: 1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
    textShadowColor: 'rgba(255, 122, 46, 0.65)',
    textShadowOffset: { width: 0, height: 6 },
    textShadowRadius: 32,
    width: '100%',
  },
  label: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: space[1],
    fontVariant: ['tabular-nums'],
  },
  rangePill: {
    backgroundColor: 'rgba(22, 20, 31, 0.68)',
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    ...shadow.card,
    overflow: 'hidden',
    position: 'relative',
  },
  rangePillSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  range: {
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
    fontSize: 11,
    fontWeight: '600',
    color: colors.textTertiary,
    textAlign: 'center',
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
  },
})
