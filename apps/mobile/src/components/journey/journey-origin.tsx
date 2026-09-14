import React from 'react'
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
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
 * İlk dinleme köprüsü — CinematicCard degrade, 1:1 squircle ve iç kenarlık sistemi.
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
  const artSize = Math.min(240, Math.max(180, windowWidth - space[6] * 2 - 48))

  return (
    <View style={styles.origin} accessibilityLabel="First listen origin scene">
      <LinearGradient
        colors={['rgba(31, 28, 44, 0.82)', 'rgba(16, 14, 26, 0.94)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.cinematicCard}
      >
        {/* Üst kenar iç ışık çizgisi (1px highlight) */}
        <View style={styles.topLightHighlight} />

        <View style={styles.storyCol}>
          <View style={styles.headerStack}>
            <View style={[styles.eyebrowBadge, { borderColor: `${accentColor}44` }]}>
              <Text variant="eyebrow" color={accentColor} style={styles.badgeText}>
                FIRST LISTEN
              </Text>
            </View>
            <Text style={styles.serifHeader}>Where your journey began</Text>
          </View>

          {origin ? (
            <Text variant="eyebrow" style={styles.date}>
              {origin.day} {origin.month} {origin.year}
            </Text>
          ) : null}

          <View style={styles.trackInfo}>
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
          </View>

          <View style={styles.metrics}>
            <View style={styles.metricItem}>
              <Text variant="num" style={styles.statNum}>
                {nf.format(totalPlays)}
              </Text>
              <Text variant="eyebrow" color={colors.textTertiary}>
                TOTAL PLAYS
              </Text>
            </View>
            <View style={[styles.metricItem, styles.journeyMarker]}>
              <Text variant="num" style={styles.journeyYears}>
                {journeyStartYear} — {journeyEndYear}
              </Text>
              <Text variant="eyebrow" color={colors.textTertiary}>
                EXPANSE
              </Text>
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
      </LinearGradient>

      <View style={[styles.spine, { backgroundColor: accentColor }]} />
    </View>
  )
}

const styles = StyleSheet.create({
  origin: {
    paddingHorizontal: space[4],
    paddingTop: space[4],
    paddingBottom: space[6],
  },
  cinematicCard: {
    borderRadius: radius.xl,
    padding: space[5],
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.45,
    shadowRadius: 28,
    elevation: 8,
    gap: space[5],
  },
  topLightHighlight: {
    position: 'absolute',
    top: 0,
    left: space[4],
    right: space[4],
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  storyCol: { gap: space[3] },
  headerStack: { gap: space[2], alignItems: 'flex-start' },
  eyebrowBadge: {
    paddingHorizontal: space[3],
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
  },
  badgeText: {
    letterSpacing: 1.2,
    fontSize: 10,
    fontWeight: '700',
  },
  serifHeader: {
    fontFamily: fontFamily.serifItalic,
    fontSize: 20,
    lineHeight: 26,
    color: colors.textPrimary,
  },
  date: {
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }),
  },
  trackInfo: {
    gap: space[1],
    marginTop: space[1],
  },
  artist: {
    fontFamily: fontFamily.socialBold,
    fontSize: 28,
    lineHeight: 32,
  },
  trackTitle: {
    fontSize: 18,
    lineHeight: 24,
  },
  metrics: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: space[3],
    paddingTop: space[4],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  metricItem: { gap: space[1] },
  statNum: {
    fontFamily: fontFamily.analytics,
    fontSize: 28,
    lineHeight: 32,
  },
  journeyMarker: { alignItems: 'flex-end' },
  journeyYears: {
    fontFamily: fontFamily.analytics,
    fontSize: 22,
    lineHeight: 26,
  },
  artCol: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space[1],
  },
  artFrame: {
    borderRadius: radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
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
    opacity: 0.4,
    marginTop: space[6],
    alignSelf: 'center',
  },
})

