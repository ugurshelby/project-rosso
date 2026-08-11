import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import type { RecapPeakDay } from '@/lib/recap-types'
import { cleanTrackTitle } from '@/lib/recap-clean-title'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapBigDate } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapPeakDayCard({ data }: { data: RecapPeakDay }) {
  const reduced = usePrefersReducedMotion()
  const tracks = data.tracks.slice(0, 3)

  return (
    <RecapCardFrame backgroundColor={colors.bg}>
      <FadeIn reduced={reduced}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <Text style={styles.eyebrow}>{trUpper('en yoğun gün')}</Text>
            <View style={styles.signature}>
              <RecapBigText style={styles.datePart} minScale={0.55}>
                {formatRecapBigDate(data.day)}
              </RecapBigText>
              <View style={styles.sep} />
              <RecapBigText style={styles.minutesPart} minScale={0.5}>
                {`${formatNumber(data.minutes)} `}
                <Text style={styles.minutesUnit}>{trUpper('dakika')}</Text>
              </RecapBigText>
            </View>
          </View>

          <View style={styles.listSection}>
            <Text style={styles.listTitle}>{trUpper("o günün ilk 3'ü")}</Text>
            {tracks.map((t, i) => (
              <View key={`${t.title}-${i}`} style={styles.row}>
                <Text style={styles.rank}>{String(i + 1).padStart(2, '0')}</Text>
                <RecapImage uri={t.image_url} style={styles.thumb} contentFit="cover" />
                <View style={styles.trackMeta}>
                  <RecapBigText style={styles.trackTitle} lines={2} minScale={0.7}>
                    {cleanTrackTitle(t.title)}
                  </RecapBigText>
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
    paddingHorizontal: space[5],
    paddingVertical: space[6],
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hero: {
    alignItems: 'center',
    gap: space[4],
    width: '100%',
    maxWidth: 360,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.6,
    color: colors.textTertiary,
    textAlign: 'center',
  },
  signature: {
    flexDirection: 'column',
    alignItems: 'center',
    gap: space[4],
    width: '100%',
  },
  datePart: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
  },
  sep: {
    width: 48,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  minutesPart: {
    fontFamily: fontFamily.display,
    fontSize: 20,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  minutesUnit: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    letterSpacing: 1.4,
    color: 'rgba(255,255,255,0.45)',
  },
  listSection: {
    width: '100%',
    maxWidth: 320,
    gap: space[4],
    flex: 1,
    justifyContent: 'center',
  },
  listTitle: {
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    textAlign: 'center',
    marginBottom: space[2],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    marginBottom: space[3],
    width: '100%',
    maxWidth: 300,
    alignSelf: 'center',
  },
  rank: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    letterSpacing: 0.08,
    color: colors.accentHover,
    width: 20,
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 4,
    backgroundColor: colors.surfaceHi,
  },
  trackMeta: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  trackTitle: {
    fontSize: fontSize.base,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  trackArtist: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
  },
})
