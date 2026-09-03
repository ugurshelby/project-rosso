import React from 'react'
import { StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { CoverArt } from '@/components/cover-art'
import { Text } from '@/components/ui'
import type { JourneyArc } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

function parseOriginDate(iso: string): { day: number; month: string; year: number } | null {
  if (!iso) return null
  try {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return null
    return {
      day: d.getDate(),
      month: d.toLocaleDateString('en-US', { month: 'long' }),
      year: d.getFullYear(),
    }
  } catch {
    return null
  }
}

const nf = new Intl.NumberFormat('en-US')

/**
 * İlk dinleme köprüsü — web `JourneyOrigin` (referans kalite çubuğu).
 */
export function JourneyOrigin({
  arc,
  totalPlays,
  journeyStartYear,
  journeyEndYear,
  accentColor,
}: {
  arc: JourneyArc
  totalPlays: number
  journeyStartYear: number
  journeyEndYear: number
  accentColor: string
}) {
  const origin = parseOriginDate(arc.firstTrack.playedAt)

  return (
    <View style={styles.origin} accessibilityLabel="First listen">
      <View style={styles.storyCol}>
        <Text variant="eyebrow" color={accentColor}>First listen</Text>
        <Text variant="label" color={colors.textTertiary}>Where your Journey began</Text>

        {origin ? (
          <Text variant="num" style={styles.date}>
            {origin.day} {origin.month} {origin.year}
          </Text>
        ) : null}

        <Text variant="display" style={styles.artist} numberOfLines={2}>
          {arc.firstTrack.artist}
        </Text>
        <Text variant="heading" color={colors.textSecondary} numberOfLines={3}>
          {arc.firstTrack.title}
        </Text>

        <View style={styles.metrics}>
          <View>
            <Text variant="num" style={styles.statNum}>{nf.format(totalPlays)}</Text>
            <Text variant="eyebrow" color={colors.textTertiary}>plays · to today</Text>
          </View>
          <View style={styles.journeyMarker}>
            <Text variant="num" style={styles.journeyYears}>
              {journeyStartYear} — {journeyEndYear}
            </Text>
            <Text variant="eyebrow" color={colors.textTertiary}>Your Journey</Text>
          </View>
        </View>
      </View>

      <View style={styles.artCol}>
        <View style={styles.artFrame}>
          <CoverArt
            url={arc.firstTrack.imageUrl}
            title={arc.firstTrack.title}
            subtitle={arc.firstTrack.artist}
            size={280}
            radius={radius.lg}
          />
          <View style={styles.artVignette} />
          {!arc.firstTrack.imageUrl ? (
            <View style={styles.artIcon}>
              <Ionicons name="musical-notes" size={40} color={colors.textTertiary} />
            </View>
          ) : null}
        </View>
      </View>

      <View style={[styles.spine, { backgroundColor: accentColor }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  origin: {
    minHeight: 420,
    paddingHorizontal: space[5],
    paddingVertical: space[8],
    gap: space[8],
  },
  storyCol: { gap: space[3] },
  date: {
    fontFamily: fontFamily.display,
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -1,
    marginTop: space[2],
  },
  artist: {
    fontFamily: fontFamily.display,
    fontSize: 32,
    lineHeight: 38,
    marginTop: space[4],
  },
  metrics: {
    marginTop: space[6],
    gap: space[5],
  },
  statNum: { fontSize: 28, lineHeight: 32 },
  journeyMarker: { gap: space[1] },
  journeyYears: { fontSize: 24, lineHeight: 28 },
  artCol: { alignItems: 'center' },
  artFrame: {
    width: 280,
    height: 280,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  artVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 9, 16, 0.12)',
  },
  artIcon: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spine: {
    width: 48,
    height: 2,
    opacity: 0.5,
    marginTop: space[4],
  },
})
