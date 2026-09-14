import React, { useMemo } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Text } from '@/components/ui'
import { VIBE_CARDS, type VibeCardId } from '@/lib/vibe-cards/data'
import {
  pickJourneyHeroCompanions,
  type JourneyVibeArtSlug,
} from '@/lib/vibe-cards/journey-hero-picks'
import { JourneyVibeTile } from './journey-vibe-tile'
import { colors, space } from '@/theme/tokens'

/**
 * Journey açılış — vibe kimlik kartı + eşlik mozaiği (web JourneyHero).
 */
export function JourneyHero({
  vibeCardId,
  userSeed,
  accentColor,
}: {
  vibeCardId: VibeCardId
  userSeed: string
  accentColor: string
}) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const vibeCard = VIBE_CARDS[vibeCardId]
  const companions = useMemo(
    () => pickJourneyHeroCompanions(vibeCardId, userSeed),
    [vibeCardId, userSeed],
  )

  const isSmallDevice = windowHeight < 720 || windowWidth < 380
  const heroTileSize = isSmallDevice ? 160 : 192
  const heroMinHeight = Math.max(380, Math.min(560, windowHeight - 140))

  return (
    <View
      style={[styles.hero, { minHeight: heroMinHeight }]}
      accessibilityLabel="Journey opening"
    >
      <View style={styles.companionField} pointerEvents="none">
        {companions.map((slug, i) => (
          <View
            key={slug}
            style={[
              styles.companionSlot,
              {
                top: `${14 + (i % 3) * 20}%`,
                left: `${6 + (i % 4) * 22}%`,
                opacity: 0.32 + (i % 3) * 0.08,
              },
            ]}
          >
            <JourneyVibeTile slug={slug as JourneyVibeArtSlug} variant="companion" size={isSmallDevice ? 48 : 54} />
          </View>
        ))}
      </View>

      <View pointerEvents="none" style={styles.scrim} />

      <View style={styles.stage}>
        <JourneyVibeTile slug={vibeCardId as JourneyVibeArtSlug} variant="hero" size={heroTileSize} />
        <View style={styles.titlePlaque}>
          <Text variant="eyebrow" color={accentColor}>Your identity card</Text>
          <Text variant="label" color={colors.textSecondary} style={styles.vibeName}>
            {vibeCard.nameEn}
          </Text>
          <Text variant="display" style={styles.title}>Journey</Text>
        </View>
      </View>

      <View style={styles.scrollCue}>
        <View style={[styles.scrollLine, { backgroundColor: accentColor }]} />
        <Text variant="eyebrow" color={colors.textTertiary}>Scroll</Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: space[5],
    paddingTop: space[4],
    paddingBottom: space[10],
    justifyContent: 'center',
    overflow: 'hidden',
  },
  companionField: {
    ...StyleSheet.absoluteFillObject,
  },
  companionSlot: {
    position: 'absolute',
  },
  stage: {
    alignItems: 'center',
    gap: space[4],
  },
  titlePlaque: {
    alignItems: 'center',
    gap: space[1],
  },
  vibeName: { letterSpacing: 1 },
  title: { marginTop: space[1] },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 9, 16, 0.42)',
  },
  scrollCue: {
    position: 'absolute',
    bottom: space[3],
    alignSelf: 'center',
    alignItems: 'center',
    gap: space[1],
  },
  scrollLine: {
    width: 1,
    height: 22,
    opacity: 0.6,
  },
})

