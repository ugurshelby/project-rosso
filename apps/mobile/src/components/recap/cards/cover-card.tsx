import React, { useEffect, useState } from 'react'
import { Animated, StyleSheet, View, useWindowDimensions } from 'react-native'
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { Text } from '@/components/ui'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapBigText } from '../recap-big-text'
import { recapCoverArtUri, type RecapCoverArtId } from '@/lib/recap-cover'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { getWebBase } from '@/lib/web-base'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Kart 1 — vibe kapak, scrim, dönem başlığı (web cover-card mobil portu).
 */
export function RecapCoverCard({
  title,
  coverArtId,
  issueLabel,
}: {
  title: string
  coverArtId: string
  issueLabel: string
}) {
  const reduced = usePrefersReducedMotion()
  const { width } = useWindowDimensions()
  const artSize = Math.min(width * 0.72, 320)
  const webBase = getWebBase()
  const uri =
    webBase ? recapCoverArtUri(coverArtId as RecapCoverArtId, webBase) : null

  /**
   * `useState` başlatıcısı — `useRef(new Animated.Value(…)).current` her
   * render'da yeni bir nesne kurar (ref onu atsa da kurulum maliyeti ödenir)
   * ve React 19'da render sırasında ref okumak kural ihlali sayılır.
   * Aynı desen `ui/marquee.tsx` ve `ui/states.tsx`'te de kullanılıyor.
   *
   * Davranış eşdeğer: başlatıcı yalnız ilk render'da koşar, `reduced`
   * sonradan değişirse aşağıdaki effect zaten erken dönüyor — yani iki
   * kalıpta da değer ilk kurulduğu gibi kalır.
   */
  const [titleOpacity] = useState(() => new Animated.Value(reduced ? 1 : 0))
  const [artScale] = useState(() => new Animated.Value(reduced ? 1 : 0.96))

  useEffect(() => {
    if (reduced) return
    Animated.parallel([
      Animated.timing(titleOpacity, {
        toValue: 1,
        duration: 220,
        delay: 180,
        useNativeDriver: true,
      }),
      Animated.spring(artScale, {
        toValue: 1,
        stiffness: 60,
        damping: 22,
        mass: 1,
        useNativeDriver: true,
      }),
    ]).start()
  }, [reduced, titleOpacity, artScale])

  return (
    <RecapCardFrame backgroundColor={colors.canvasBlack}>
      {uri ? (
        <>
          <Image
            source={{ uri }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            alt=""
            accessible={false}
          />
          <View style={styles.mirrorOverlay} />
        </>
      ) : null}

      <LinearGradient
        colors={[
          'rgba(0,0,0,0.55)',
          'rgba(0,0,0,0.35)',
          'rgba(0,0,0,0.72)',
          'rgba(0,0,0,0.92)',
        ]}
        locations={[0, 0.4, 0.78, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />

      <View style={styles.content}>
        <Animated.View
          style={[
            styles.artWrap,
            { width: artSize, height: artSize, transform: [{ scale: artScale }] },
          ]}
        >
          {uri ? (
            <Image
              source={{ uri }}
              style={styles.art}
              contentFit="contain"
              cachePolicy="memory-disk"
              alt=""
              accessible={false}
            />
          ) : (
            <View style={[styles.art, styles.artFallback]} />
          )}
        </Animated.View>

        <Animated.View style={{ opacity: titleOpacity }}>
          {/* §19.6 — 64px başlık. `JULY 2026` Efendim'in ekranında kırpıktı
              (`23:16:41`). Uzun dönem etiketleri iki satıra yayılabilsin. */}
          <RecapBigText style={styles.title} lines={2} minScale={0.5} accessibilityRole="header">
            {title}
          </RecapBigText>
          <Text variant="label" color={colors.textTertiary} style={styles.issue}>
            {issueLabel}
          </Text>
        </Animated.View>
      </View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  mirrorOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.25)',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[5],
    gap: space[6],
  },
  artWrap: {
    borderRadius: 2,
    overflow: 'hidden',
  },
  art: {
    width: '100%',
    height: '100%',
  },
  artFallback: {
    backgroundColor: colors.surfaceHi,
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 64,
    color: colors.textPrimary,
    letterSpacing: -2,
    textAlign: 'center',
  },
  issue: {
    textAlign: 'center',
    marginTop: space[2],
    letterSpacing: 0.14,
    fontSize: fontSize.xs,
  },
})
