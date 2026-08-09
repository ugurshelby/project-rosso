import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapObsession } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatRecapMonthYear } from '@/lib/recap-parse'
import { formatNumber } from '@/lib/format'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapObsessionCard({ data }: { data: RecapObsession }) {
  const reduced = usePrefersReducedMotion()
  const donem = formatRecapMonthYear(data.peak_window_start)
  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.head}>
          <Text style={styles.eyebrow}>SAPLANDIĞIN ŞARKI</Text>
          <RecapBigText style={styles.title}>{data.title}</RecapBigText>
          <Text style={styles.artist}>{data.artist}</Text>
        </View>

        <View style={styles.stats}>
          <RecapBigText style={styles.bigNum}>{formatNumber(data.peak_window_plays)}</RecapBigText>
          <Text style={styles.bigUnit}>KEZ · 30 GÜNDE</Text>

          <View style={styles.metaRow}>
            <MetaItem label="Toplam" value={formatNumber(data.plays)} />
            <MetaItem label="Saat" value={data.hours.toFixed(1)} />
            {donem ? <MetaItem label="Zirve" value={donem} wide /> : null}
          </View>
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

function MetaItem({
  label,
  value,
  wide,
}: {
  label: string
  value: string
  wide?: boolean
}) {
  return (
    <View style={[styles.metaItem, wide && styles.metaWide]}>
      <Text style={styles.metaLabel}>{label}</Text>
      <Text style={styles.metaValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  head: { flex: 1, justifyContent: 'center' },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[2],
  },
  title: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  artist: {
    fontSize: fontSize.base,
    color: colors.textSecondary,
    marginTop: space[2],
  },
  stats: { marginTop: space[4] },
  bigNum: {
    fontFamily: fontFamily.display,
    fontSize: 48,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  bigUnit: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.1,
    color: colors.textTertiary,
    marginTop: space[1],
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
    marginTop: space[6],
  },
  metaItem: { minWidth: 72 },
  metaWide: { minWidth: 120 },
  metaLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1,
    color: colors.textTertiary,
  },
  metaValue: {
    fontSize: fontSize.sm,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: 2,
  },
})
