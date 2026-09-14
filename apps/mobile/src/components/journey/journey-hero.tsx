import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Text } from '@/components/ui'
import { VIBE_CARDS, type VibeCardId } from '@/lib/vibe-cards/data'
import type { JourneyVibeArtSlug } from '@/lib/vibe-cards/journey-hero-picks'
import { JourneyVibeTile } from './journey-vibe-tile'
import { colors, radius, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

/**
 * Journey açılış — 1:1 Vibe kimlik kartı + Editoryal dönem girişi.
 * Apple Design + Imagegen Mobile standartları (ferah, uncropped 1:1 sahne).
 */
export function JourneyHero({
  vibeCardId,
  accentColor,
  startYear,
  endYear,
}: {
  vibeCardId: VibeCardId
  userSeed?: string
  accentColor: string
  startYear?: number
  endYear?: number
}) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions()
  const vibeCard = VIBE_CARDS[vibeCardId]

  const isSmallDevice = windowHeight < 720 || windowWidth < 380
  const heroTileSize = Math.min(260, Math.max(200, windowWidth - space[6] * 2))
  const minHeroHeight = Math.max(480, Math.min(640, windowHeight - 100))

  const periodLabel =
    startYear && endYear
      ? `${startYear} — ${endYear}`
      : `${new Date().getFullYear() - 7} — ${new Date().getFullYear()}`

  return (
    <View
      style={[styles.hero, { minHeight: minHeroHeight }]}
      accessibilityLabel="Journey opening hero"
    >
      {/* Yumuşak ortam tür ışıması (ambient glow) */}
      <View
        pointerEvents="none"
        style={[
          styles.ambientGlow,
          {
            backgroundColor: accentColor,
            width: heroTileSize * 1.15,
            height: heroTileSize * 1.15,
          },
        ]}
      />

      {/* 1:1 Uncropped Vibe Card Sahnesi */}
      <View style={styles.stage}>
        <View style={styles.cardContainer}>
          <JourneyVibeTile
            slug={vibeCardId as JourneyVibeArtSlug}
            variant="hero"
            size={heroTileSize}
          />
        </View>

        {/* Editoryal Tipografi Plaketi */}
        <View style={styles.titlePlaque}>
          <View style={[styles.vibeBadge, { borderColor: `${accentColor}40` }]}>
            <Text
              variant="eyebrow"
              color={accentColor}
              style={styles.vibeBadgeText}
            >
              {vibeCard?.nameEn ?? 'Musical Odyssey'}
            </Text>
          </View>

          <Text style={styles.serifSubtitle}>
            Where your story echoes in sound
          </Text>

          <Text style={styles.periodHeadline}>
            {periodLabel}
          </Text>
        </View>
      </View>

      {/* Scroll İpucu */}
      <View style={styles.scrollCue}>
        <View style={[styles.scrollLine, { backgroundColor: accentColor }]} />
        <Text variant="eyebrow" color={colors.textTertiary} style={styles.scrollCueText}>
          SCROLL TO EXPLORE
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  hero: {
    paddingHorizontal: space[5],
    paddingTop: space[8],
    paddingBottom: space[12],
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  ambientGlow: {
    position: 'absolute',
    borderRadius: radius.full,
    opacity: 0.18,
    transform: [{ scale: 1.2 }],
  },
  stage: {
    alignItems: 'center',
    gap: space[5],
    zIndex: 2,
    width: '100%',
  },
  cardContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titlePlaque: {
    alignItems: 'center',
    gap: space[2],
    width: '100%',
  },
  vibeBadge: {
    paddingHorizontal: space[3],
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    marginBottom: space[1],
  },
  vibeBadgeText: {
    letterSpacing: 1.2,
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  serifSubtitle: {
    fontFamily: fontFamily.serifItalic,
    fontSize: 18,
    lineHeight: 24,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  periodHeadline: {
    fontFamily: fontFamily.socialBold,
    fontSize: 42,
    lineHeight: 46,
    letterSpacing: 1.5,
    color: '#FFFFFF',
    textAlign: 'center',
  },
  scrollCue: {
    marginTop: space[8],
    alignItems: 'center',
    gap: space[2],
  },
  scrollLine: {
    width: 1,
    height: 24,
    opacity: 0.6,
  },
  scrollCueText: {
    fontSize: 10,
    letterSpacing: 2,
  },
})

