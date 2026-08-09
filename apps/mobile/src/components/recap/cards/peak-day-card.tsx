import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapPeakDay } from '@/lib/recap-types'
import { cleanTrackTitle } from '@/lib/recap-clean-title'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapBigDate } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapPeakDayCard({ data }: { data: RecapPeakDay }) {
  const reduced = usePrefersReducedMotion()
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame backgroundColor="#050506" style={recapCardChrome.pad}>
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.head}>
          <Text style={styles.eyebrow}>EN YOĞUN GÜN</Text>
          <RecapBigText style={styles.date}>{formatRecapBigDate(data.day)}</RecapBigText>
          <Text style={styles.meta}>
            {formatNumber(data.minutes)}
            <Text style={styles.metaUnit}> DAKİKA</Text>
          </Text>
        </View>

        <View style={styles.stamps}>
          {data.tracks.slice(0, 3).map((t, i) => (
            <View key={`${t.title}-${i}`} style={styles.stamp}>
              <View style={styles.thumb}>
                {t.image_url ? (
                  <RecapImage uri={t.image_url} style={styles.thumbImg} contentFit="contain" />
                ) : (
                  <View style={styles.thumbFallback}>
                    <Ionicons name="musical-notes" size={14} color={colors.textTertiary} />
                  </View>
                )}
              </View>
              <Text style={styles.capTitle}>{cleanTrackTitle(t.title)}</Text>
              {t.artist ? <Text style={styles.capArtist}>{t.artist}</Text> : null}
            </View>
          ))}
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  head: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[2],
  },
  date: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    color: colors.textPrimary,
    letterSpacing: -1,
    marginBottom: space[3],
  },
  meta: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  metaUnit: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.45)',
  },
  stamps: {
    flexDirection: 'row',
    gap: space[4],
    alignItems: 'flex-end',
    marginTop: space[4],
  },
  stamp: { maxWidth: '30%' },
  thumb: {
    width: 52,
    height: 52,
    backgroundColor: '#131317',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: space[2],
  },
  thumbImg: { width: '100%', height: '100%' },
  thumbFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capTitle: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  capArtist: {
    fontSize: 10,
    color: colors.textTertiary,
    marginTop: 2,
  },
})
