import React from 'react'
import { StyleSheet, View } from 'react-native'
import { PressableCard, Text } from '@/components/ui'
import { colors, space } from '@/theme/tokens'

/**
 * Yolculuk finale — ufuk çizgisi + Recap CTA (web `journey-view` finale, MJ-4).
 */
export function JourneyFinale({
  accentColor,
  onRecapArchive,
}: {
  accentColor: string
  onRecapArchive: () => void
}) {
  return (
    <View style={styles.finale} accessibilityLabel="Yolculuk sonu">
      <View style={[styles.horizon, { backgroundColor: accentColor }]} />
      <Text variant="eyebrow" color={colors.textTertiary}>Yolculuk devam ediyor</Text>
      <Text variant="body" color={colors.textSecondary} style={styles.line}>
        Every listen is a new line — the story does not end here.
      </Text>
      <PressableCard style={styles.cta} onPress={onRecapArchive}>
        <Text variant="body" color={colors.accent} style={styles.ctaText}>
          Back to Recap archive
        </Text>
      </PressableCard>
    </View>
  )
}

const styles = StyleSheet.create({
  finale: {
    paddingHorizontal: space[5],
    paddingTop: space[8],
    paddingBottom: space[4],
    alignItems: 'center',
  },
  horizon: {
    width: '60%',
    height: 2,
    opacity: 0.5,
    marginBottom: space[6],
  },
  line: {
    marginTop: space[3],
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 320,
  },
  cta: {
    marginTop: space[6],
    alignSelf: 'stretch',
    borderColor: colors.accent,
  },
  ctaText: { fontWeight: '700', textAlign: 'center' },
})
