import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CoverArt } from '@/components/cover-art'
import { Text } from '@/components/ui'
import { formatNumber } from '@/lib/format'
import { displayTrackTitle, formatPlayedAt } from '@/lib/journey-display-title'
import type { JourneyArc } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Bugün — son parça + araba ölçüm şeridi (web `journey-view` today, MJ-4).
 */
export function JourneyToday({ arc, accentColor }: { arc: JourneyArc; accentColor: string }) {
  const stamp = formatPlayedAt(arc.lastTrack.playedAt)

  return (
    <View style={styles.today} accessibilityLabel="Today">
      <View style={styles.stage}>
        {arc.lastTrack.trackId || arc.lastTrack.imageUrl ? (
          <View style={styles.coverFrame}>
            <CoverArt
              url={arc.lastTrack.imageUrl}
              title={arc.lastTrack.title}
              subtitle={arc.lastTrack.artist}
              size={120}
              radius={radius.md}
            />
            <View style={[styles.coverGlow, { backgroundColor: accentColor }]} />
          </View>
        ) : null}

        <View style={styles.plaque}>
          <Text variant="eyebrow" color={accentColor}>Today</Text>
          <Text variant="display" style={styles.artist} numberOfLines={2}>
            {arc.lastTrack.artist}
          </Text>
          <Text variant="heading" color={colors.textSecondary} numberOfLines={3}>
            {displayTrackTitle(arc.lastTrack.title)}
          </Text>
          {stamp ? (
            <Text variant="label" color={colors.textTertiary} style={styles.stamp}>
              {stamp}
            </Text>
          ) : null}
        </View>
      </View>

      {arc.car ? (
        <View style={styles.carStrip}>
          <View style={styles.carItem}>
            <Text variant="eyebrow" color={colors.textTertiary}>Arabada</Text>
            <Text variant="num" style={styles.carValue}>
              {formatNumber(Math.round(arc.car.hours))}
              <Text variant="label" color={colors.textTertiary}> hours</Text>
            </Text>
          </View>
          <View style={styles.carItem}>
            <Text variant="eyebrow" color={colors.textTertiary}>Yolculuk</Text>
            <Text variant="num" style={styles.carValue}>
              {formatNumber(arc.car.sessions)}
              <Text variant="label" color={colors.textTertiary}> seans</Text>
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  today: {
    paddingHorizontal: space[5],
    paddingVertical: space[8],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: space[6],
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space[5],
  },
  coverFrame: {
    width: 120,
    height: 120,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  coverGlow: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.15,
  },
  plaque: { flex: 1, gap: space[2] },
  artist: {
    fontFamily: fontFamily.display, fontSize: 28, lineHeight: 34, marginTop: space[1] },
  stamp: { marginTop: space[2] },
  carStrip: {
    flexDirection: 'row',
    gap: space[8],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  carItem: { gap: space[1] },
  carValue: { fontSize: 22, lineHeight: 28 },
})
