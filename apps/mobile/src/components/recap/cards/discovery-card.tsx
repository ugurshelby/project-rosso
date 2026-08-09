import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { RecapImage } from '../recap-image'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapDiscovery } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapMonthLabel } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapDiscoveryCard({ data }: { data: RecapDiscovery }) {
  const reduced = usePrefersReducedMotion()
  const ay = formatRecapMonthLabel(data.month_start)
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.manifesto}>
          <Text style={styles.eyebrow}>EN ÇOK KEŞFETTİĞİN AY</Text>
          <RecapBigText style={styles.month}>{ay}</RecapBigText>
          <RecapBigText style={styles.count}>
            {formatNumber(data.new_artists)}
            <Text style={styles.countUnit}> YENİ SANATÇI</Text>
          </RecapBigText>
          <Text style={styles.sub}>
            {formatNumber(data.new_tracks)}
            <Text style={styles.subUnit}> YENİ ŞARKI</Text>
          </Text>
        </View>

        <View style={styles.cells}>
          {data.top_track ? (
            <DiscoveryCell
              label="ŞARKI"
              title={data.top_track.title}
              meta={data.top_track.artist}
              uri={data.top_track.image_url}
              offset
            />
          ) : null}
          {data.top_artist ? (
            <DiscoveryCell
              label="SANATÇI"
              title={data.top_artist.name}
              uri={data.top_artist.image_url}
            />
          ) : null}
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

function DiscoveryCell({
  label,
  title,
  meta,
  uri,
  offset,
}: {
  label: string
  title: string
  meta?: string | null
  uri: string | null
  offset?: boolean
}) {
  return (
    <View style={[styles.cell, offset && styles.cellOffset]}>
      <View style={styles.square}>
        {uri ? (
          <RecapImage uri={uri} style={styles.squareImg} contentFit="contain" />
        ) : (
          <View style={styles.squareFallback}>
            <Ionicons name="musical-notes" size={18} color={colors.textTertiary} />
          </View>
        )}
      </View>
      <Text style={styles.capLabel}>{label}</Text>
      <Text style={styles.capTitle}>{title}</Text>
      {meta ? <Text style={styles.capMeta}>{meta}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  manifesto: { flex: 1, justifyContent: 'center' },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[2],
  },
  month: {
    fontFamily: fontFamily.display,
    fontSize: 42,
    color: colors.textPrimary,
    letterSpacing: -1,
    marginBottom: space[4],
  },
  count: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.textPrimary,
  },
  countUnit: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
  },
  sub: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: space[2],
  },
  subUnit: {
    fontSize: fontSize.xs,
    color: 'rgba(255,255,255,0.45)',
  },
  cells: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    gap: space[4],
    marginTop: space[4],
  },
  cell: { maxWidth: '46%' },
  cellOffset: { marginTop: space[6] },
  square: {
    width: 88,
    height: 88,
    backgroundColor: '#131317',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: space[2],
  },
  squareImg: { width: '100%', height: '100%' },
  squareFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  capLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textTertiary,
  },
  capTitle: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  capMeta: {
    fontSize: fontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
})
