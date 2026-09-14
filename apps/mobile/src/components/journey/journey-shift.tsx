import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { formatNumber, formatPercent } from '@/lib/format'
import type { JourneyYear } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'

/**
 * En büyük kırılma — web `journey-view` shift bölümü (MJ-4).
 */
export function JourneyShift({
  prevOfBreak,
  breakpointYear,
  fromAccent,
  toAccent,
}: {
  prevOfBreak: JourneyYear
  breakpointYear: JourneyYear
  fromAccent: string
  toAccent: string
}) {
  return (
    <View
      style={[
        styles.shift,
        {
          borderColor: `${toAccent}40`,
          backgroundColor: `${fromAccent}12`,
        },
      ]}
      accessibilityLabel="Biggest shift"
    >
      <View style={styles.head}>
        <Text variant="eyebrow" color={fromAccent}>Biggest shift</Text>
        <Text variant="heading" style={styles.chapter}>
          {prevOfBreak.genreLabel}
          <Text variant="heading" color={colors.textTertiary}> → </Text>
          {breakpointYear.genreLabel}
        </Text>
      </View>

      <View style={styles.diptych}>
        <View style={[styles.panel, { borderColor: `${fromAccent}55` }]}>
          <Text variant="eyebrow" color={colors.textTertiary}>Before</Text>
          <Text variant="num" style={[styles.panelYear, { color: fromAccent }]}>
            {prevOfBreak.year}
          </Text>
          <Text variant="body" numberOfLines={2}>{prevOfBreak.genreLabel}</Text>
        </View>

        <View style={styles.fault} accessibilityElementsHidden>
          <View
            style={[
              styles.faultCore,
              {
                backgroundColor: fromAccent,
                shadowColor: toAccent,
              },
            ]}
          />
        </View>

        <View style={[styles.panel, styles.panelAfter, { borderColor: `${toAccent}55` }]}>
          <Text variant="eyebrow" color={colors.textTertiary}>After</Text>
          <Text variant="num" style={[styles.panelYear, { color: toAccent }]}>
            {breakpointYear.year}
          </Text>
          <Text variant="body" numberOfLines={2}>{breakpointYear.genreLabel}</Text>
        </View>
      </View>

      <View style={styles.signals}>
        <View style={styles.signal}>
          <Text variant="eyebrow" color={colors.textTertiary}>Discovery</Text>
          <Text variant="label">
            {formatPercent(prevOfBreak.discoveryRate)}
            <Text variant="label" color={colors.textTertiary}> → </Text>
            {formatPercent(breakpointYear.discoveryRate)}
          </Text>
        </View>
        <View style={styles.signal}>
          <Text variant="eyebrow" color={colors.textTertiary}>Plays</Text>
          <Text variant="label">
            {formatNumber(prevOfBreak.playCount)}
            <Text variant="label" color={colors.textTertiary}> → </Text>
            {formatNumber(breakpointYear.playCount)}
          </Text>
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  shift: {
    marginHorizontal: space[4],
    marginTop: space[6],
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    gap: space[4],
  },
  head: { gap: space[1] },
  chapter: { marginTop: space[1], fontSize: 20, lineHeight: 26 },
  diptych: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  panel: {
    flex: 1,
    minWidth: 0,
    padding: space[3],
    borderRadius: radius.md,
    borderWidth: 1,
    gap: space[1],
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  panelAfter: {
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  panelYear: {
    fontSize: 26,
    lineHeight: 30,
    letterSpacing: -0.5,
  },
  fault: {
    width: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  faultCore: {
    width: 3,
    height: 48,
    borderRadius: radius.full,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
  },
  signals: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space[4],
    paddingTop: space[2],
  },
  signal: { gap: space[1] },
})

