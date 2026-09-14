import React from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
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
  const { width: windowWidth } = useWindowDimensions()
  const origin = parseOriginDate(arc.firstTrack.playedAt)
  const artSize = Math.min(260, Math.max(190, windowWidth - space[5] * 2 - 32))

  return (
    <View style={styles.origin} accessibilityLabel="First listen">
      <View style={styles.storyCol}>
        <View style={styles.headerStack}>
          <Text variant="eyebrow" color={accentColor}>First listen</Text>
          <Text variant="label" color={colors.textTertiary}>Where your Journey began</Text>
        </View>

        {origin ? (
          <Text variant="eyebrow" style={styles.date}>
            {origin.day} {origin.month} {origin.year}
          </Text>
        ) : null}

        <Text
          variant="display"
          style={styles.artist}
          numberOfLines={2}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
        >
          {arc.firstTrack.artist}
        </Text>
        <Text
          variant="heading"
          color={colors.textSecondary}
          numberOfLines={2}
          style={styles.trackTitle}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          {arc.firstTrack.title}
        </Text>

        <View style={styles.metrics}>
          <View style={styles.metricItem}>
            <Text variant="num" style={styles.statNum}>{nf.format(totalPlays)}</Text>
            <Text variant="eyebrow" color={colors.textTertiary}>plays · to today</Text>
          </View>
          <View style={[styles.metricItem, styles.journeyMarker]}>
            <Text variant="num" style={styles.journeyYears}>
              {journeyStartYear} — {journeyEndYear}
            </Text>
            <Text variant="eyebrow" color={colors.textTertiary}>Your Journey</Text>
          </View>
        </View>
      </View>

      <View style={styles.artCol}>
        <View style={[styles.artFrame, { width: artSize, height: artSize }]}>
          <CoverArt
            url={arc.firstTrack.imageUrl}
            trackId={arc.firstTrack.trackId ?? undefined}
            title={arc.firstTrack.title}
            subtitle={arc.firstTrack.artist}
            size={artSize}
            radius={radius.lg}
          />
          <View style={styles.artVignette} />
          {!arc.firstTrack.imageUrl && !arc.firstTrack.trackId ? (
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
    paddingHorizontal: space[5],
    paddingTop: space[6],
    paddingBottom: space[8],
    gap: space[6],
  },
  storyCol: { gap: space[3] },
  headerStack: { gap: space[1] },
  date: {
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginTop: space[1],
  },

  artist: {
    fontFamily: fontFamily.display,
    fontSize: 30,
    lineHeight: 36,
    marginTop: space[1],
  },
  trackTitle: {
    fontSize: 20,
    lineHeight: 26,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: space[4],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  metricItem: { gap: space[1] },
  statNum: { fontSize: 26, lineHeight: 30 },
  journeyMarker: { alignItems: 'flex-end' },
  journeyYears: { fontSize: 22, lineHeight: 26 },
  artCol: {
    alignItems: 'center',
    marginTop: space[2],
  },
  artFrame: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 8,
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
    width: 40,
    height: 2,
    opacity: 0.5,
    marginTop: space[4],
    alignSelf: 'center',
  },
})

