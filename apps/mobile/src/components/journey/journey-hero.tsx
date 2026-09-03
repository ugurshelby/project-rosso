import React, { useMemo } from 'react'
import { Dimensions, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { VIBE_CARDS, type VibeCardId } from '@/lib/vibe-cards/data'
import {
  pickJourneyHeroCompanions,
  type JourneyVibeArtSlug,
} from '@/lib/vibe-cards/journey-hero-picks'
import { JourneyVibeTile } from './journey-vibe-tile'
import { colors, space } from '@/theme/tokens'

const { height: WINDOW_HEIGHT } = Dimensions.get('window')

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
  const vibeCard = VIBE_CARDS[vibeCardId]
  const companions = useMemo(
    () => pickJourneyHeroCompanions(vibeCardId, userSeed),
    [vibeCardId, userSeed],
  )

  return (
    <View style={styles.hero} accessibilityLabel="Journey opening">
      <View style={styles.companionField} pointerEvents="none">
        {companions.map((slug, i) => (
          <View
            key={slug}
            style={[
              styles.companionSlot,
              {
                top: `${12 + (i % 3) * 22}%`,
                left: `${8 + (i % 4) * 20}%`,
                opacity: 0.35 + (i % 3) * 0.08,
              },
            ]}
          >
            <JourneyVibeTile slug={slug as JourneyVibeArtSlug} variant="companion" size={56} />
          </View>
        ))}
      </View>

      {/*
        🔴 FAZ 13.2 — §19.3 SCRIM SIRASI (ölçülmüş hata).

        Bu `scrim` eskiden `styles.stage`'DEN SONRA geliyordu. RN'de sonraki
        kardeş ÜSTTE boyanır → perde, korumak istediği sahneyi bastırıyordu:
        kimlik kartı ve başlık %42 karartmanın altında kalıyordu.

        Doğru katman sırası (§19.3):
          1. companion mozaiği (arka plan)
          2. scrim (karartma)            ← BURADA
          3. içerik (kimlik kartı + başlık)   ← EN ÜSTTE

        Denetim sorusu: *"Scrim'i sildiğimde içerik daha mı iyi görünüyor?"*
        Cevap evetse sıra yanlıştır — eskiden evetti.
      */}
      <View pointerEvents="none" style={styles.scrim} />

      <View style={styles.stage}>
        <JourneyVibeTile slug={vibeCardId as JourneyVibeArtSlug} variant="hero" size={200} />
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
    minHeight: Math.max(420, WINDOW_HEIGHT * 0.72),
    paddingHorizontal: space[5],
    paddingBottom: space[8],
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
    gap: space[5],
  },
  titlePlaque: {
    alignItems: 'center',
    gap: space[1],
  },
  vibeName: { letterSpacing: 1 },
  title: { marginTop: space[2] },
  scrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 9, 16, 0.42)',
  },
  scrollCue: {
    position: 'absolute',
    bottom: space[6],
    alignSelf: 'center',
    alignItems: 'center',
    gap: space[2],
  },
  scrollLine: {
    width: 1,
    height: 28,
    opacity: 0.6,
  },
})
