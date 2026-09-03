import React from 'react'
import { StyleSheet, View } from 'react-native'
import { CoverArt } from '@/components/cover-art'
import { Text } from '@/components/ui'
import { podiumTitleLineClamp } from '@/lib/journey-immersive-scroll'
import { displayTrackTitle } from '@/lib/journey-display-title'
import type { JourneyCover } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Top-3 podyum — #1 merkez kahraman (I-FAZ 1 kuralları).
 */
export function JourneyPodium({
  covers,
  accentColor,
}: {
  covers: [JourneyCover, JourneyCover, JourneyCover]
  accentColor: string
}) {
  const [first, second, third] = covers

  return (
    <View style={styles.podium} accessibilityLabel="The year’s three most played songs">
      <PodiumSlot
        rank={2}
        cover={second}
        size={88}
        side
        accentColor={accentColor}
      />
      <PodiumSlot
        rank={1}
        cover={first}
        size={120}
        center
        accentColor={accentColor}
      />
      <PodiumSlot
        rank={3}
        cover={third}
        size={88}
        side
        accentColor={accentColor}
      />
    </View>
  )
}

function PodiumSlot({
  rank,
  cover,
  size,
  center,
  side,
  accentColor,
}: {
  rank: number
  cover: JourneyCover
  size: number
  center?: boolean
  side?: boolean
  accentColor: string
}) {
  const titleClamp = podiumTitleLineClamp()
  const title = displayTrackTitle(cover.title)
  return (
    <View style={[styles.slot, side && styles.slotSide, center && styles.slotCenter, { minWidth: titleClamp.minWidth }]}>
      <View
        style={[
          styles.artWrap,
          center && { shadowColor: accentColor, ...styles.artGlow },
        ]}
      >
        <CoverArt
          url={cover.imageUrl}
          title={cover.title}
          subtitle={cover.artist}
          size={size}
          radius={radius.md}
        />
        <View style={[styles.rankBadge, center && styles.rankBadgeCenter]}>
          <Text variant="eyebrow" color={colors.textPrimary}>#{rank}</Text>
        </View>
      </View>
      <Text
        variant={center ? 'heading' : 'label'}
        numberOfLines={titleClamp.numberOfLines}
        style={[styles.title, center && styles.titleCenter]}
      >
        {title}
      </Text>
      <Text variant="eyebrow" color={colors.textTertiary} numberOfLines={1}>
        {cover.artist}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: space[2],
    marginTop: space[4],
  },
  slot: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
    gap: space[2],
  },
  slotSide: {
    transform: [{ translateY: 12 }],
  },
  slotCenter: {
    flex: 1.15,
  },
  artWrap: {
    position: 'relative',
  },
  artGlow: {
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.45,
    shadowRadius: 16,
    elevation: 8,
  },
  rankBadge: {
    position: 'absolute',
    top: space[1],
    left: space[1],
    paddingHorizontal: space[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.scrim,
  },
  rankBadgeCenter: {
    backgroundColor: colors.accentSubtle,
  },
  title: {
    textAlign: 'center',
    lineHeight: 18,
  },
  titleCenter: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
})
