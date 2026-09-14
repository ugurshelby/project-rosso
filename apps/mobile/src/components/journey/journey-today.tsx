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
              trackId={arc.lastTrack.trackId ?? undefined}
              title={arc.lastTrack.title}
              subtitle={arc.lastTrack.artist}
              size={100}
              radius={radius.md}
            />
            <View style={[styles.coverGlow, { backgroundColor: accentColor }]} />
          </View>
        ) : null}


        <View style={styles.plaque}>
          <Text variant="eyebrow" color={accentColor}>Today</Text>
          <Text
            variant="display"
            style={styles.artist}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {arc.lastTrack.artist}
          </Text>
          <Text
            variant="heading"
            color={colors.textSecondary}
            numberOfLines={2}
            style={styles.trackTitle}
            adjustsFontSizeToFit
            minimumFontScale={0.85}
          >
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
            <Text variant="eyebrow" color={colors.textTertiary}>On the road</Text>
            <Text variant="num" style={styles.carValue}>
              {formatNumber(Math.round(arc.car.hours))}
              <Text variant="label" color={colors.textTertiary}> hours</Text>
            </Text>
          </View>
          <View style={styles.carItem}>
            <Text variant="eyebrow" color={colors.textTertiary}>Journeys</Text>
            <Text variant="num" style={styles.carValue}>
              {formatNumber(arc.car.sessions)}
              <Text variant="label" color={colors.textTertiary}> sessions</Text>
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  today: {
    paddingHorizontal: space[4],
    paddingVertical: space[6],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: space[5],
  },
  stage: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  coverFrame: {
    width: 100,
    height: 100,
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  coverGlow: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.15,
  },
  plaque: { flex: 1, minWidth: 0, gap: space[1] },
  artist: {
    fontFamily: fontFamily.display,
    fontSize: 24,
    lineHeight: 28,
    marginTop: space[1],
  },
  trackTitle: {
    fontSize: 16,
    lineHeight: 22,
  },
  stamp: { marginTop: space[1] },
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

