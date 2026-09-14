import React from 'react'
import { StyleSheet, View } from 'react-native'
import { JourneyCoverStrip } from '@/components/journey/journey-cover-strip'
import { JourneyPodium } from '@/components/journey/journey-podium'
import { Text } from '@/components/ui'
import { formatMinutesHuman, formatNumber, formatPercent } from '@/lib/format'
import { getGenreColor } from '@/lib/genre-colors'
import {
  barVisualWidth,
  buildMicroMilestones,
  formatEraChapter,
  type JourneyPeaks,
} from '@/lib/journey-covers'
import { eraLabelFromYear } from '@/lib/journey-palette'
import type { JourneyCover, JourneyYear } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const nf = new Intl.NumberFormat('en-US')

/**
 * Tek yıl bölümü — web journey-view yıl hücresi (MJ-3).
 */
export function JourneyYearSection({
  year,
  prevYear,
  covers,
  peaks,
  peakPlayCount,
  accentColor,
  onLayout,
}: {
  year: JourneyYear
  prevYear: JourneyYear | null
  covers: JourneyCover[]
  peaks: JourneyPeaks
  peakPlayCount: number
  accentColor: string
  onLayout?: (e: import('react-native').LayoutChangeEvent) => void
}) {
  const eraLabel = eraLabelFromYear(year, peakPlayCount)
  const microMilestones = buildMicroMilestones(year, peaks)
  const topShare = year.genreBreakdown[0]?.share ?? 1

  const milestoneHeadline = year.isBreakpoint
    ? 'THE BREAKPOINT'
    : eraLabel || (year.dominantShare >= 0.4 && year.genreLabel ? `${year.genreLabel.toUpperCase()} ERA` : '')

  const podiumCovers =
    covers.length >= 3
      ? ([covers[0], covers[1], covers[2]] as [JourneyCover, JourneyCover, JourneyCover])
      : null

  return (
    <View style={styles.block} onLayout={onLayout}>
      <View style={styles.yearCover}>
        {/* Büyük Tipografik Manşet — Bodoni Moda İtalik + Barlow SC Manşet */}
        <View style={styles.yearHeroRow}>
          <Text style={styles.yearSerifItalic}>{year.year}</Text>
          <View style={styles.headlineStack}>
            {milestoneHeadline ? (
              <Text
                style={[styles.milestoneHeadline, { color: accentColor }]}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
              >
                {milestoneHeadline}
              </Text>
            ) : null}
            {eraLabel && eraLabel !== milestoneHeadline ? (
              <Text variant="eyebrow" color={colors.textTertiary} style={styles.eraChapter}>
                {formatEraChapter(eraLabel)}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Kırılma Yılı Tektonik Geçiş Işığı */}
        {year.isBreakpoint ? (
          <View style={[styles.tectonicBanner, { borderColor: `${accentColor}60` }]}>
            <View style={[styles.tectonicDot, { backgroundColor: accentColor }]} />
            <Text variant="eyebrow" color="#FFFFFF" style={styles.tectonicText}>
              TECTONIC SHIFT · MUSICAL BREAKPOINT
            </Text>
          </View>
        ) : null}

        {microMilestones.length > 0 && (
          <View style={styles.milestones}>
            {microMilestones.map((m) => (
              <Text key={m} variant="label" color={colors.textTertiary}>
                {m}
              </Text>
            ))}
          </View>
        )}
      </View>

      <View style={styles.bento}>
        {/* Tür hero */}
        <View style={styles.cell}>
          <Text variant="eyebrow" color={colors.textTertiary}>Genres you played</Text>
          <Text
            variant="heading"
            style={styles.genreHero}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
          >
            {year.genreLabel || '—'}
          </Text>
          <Text variant="label" color={colors.textTertiary}>
            {nf.format(year.genreVariety)} unique genres
          </Text>
          <View style={styles.bars}>
            {year.genreBreakdown.map((g, gi) => (
              <View key={g.label} style={styles.barRow}>
                <Text variant="label" color={colors.textSecondary} style={styles.barName} numberOfLines={1}>
                  {g.label}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${barVisualWidth(g.share, topShare)}%`,
                        backgroundColor: getGenreColor(g.label),
                        opacity: gi === 0 ? 1 : 0.75,
                      },
                    ]}
                  />
                </View>
                <Text variant="eyebrow" color={colors.textTertiary} style={styles.barPct}>
                  {formatPercent(g.share)}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Keşif */}
        <View style={styles.cell}>
          <Text variant="eyebrow" color={colors.textTertiary}>Discovery</Text>
          <Text variant="num" style={styles.bigNum}>{formatPercent(year.discoveryRate)}</Text>
          <View style={styles.signalRow}>
            <SignalStat value={nf.format(year.newArtistCount)} label="new artists" />
            <SignalStat value={nf.format(year.artistCount)} label="total artists" />
          </View>
          {prevYear ? (
            <Text variant="label" color={colors.textTertiary} style={styles.delta}>
              {year.discoveryRate < prevYear.discoveryRate ? '↓' : '↑'} vs last year{' '}
              {formatPercent(prevYear.discoveryRate)}
            </Text>
          ) : null}
        </View>

        {/* Hacim */}
        <View style={styles.cell}>
          <Text variant="eyebrow" color={colors.textTertiary}>Volume</Text>
          <Text variant="num" style={styles.bigNum}>
            {formatNumber(year.playCount)}
            <Text variant="label" color={colors.textSecondary}> plays</Text>
          </Text>
          <View style={styles.signalRow}>
            <SignalStat value={formatMinutesHuman(year.totalMinutes)} label="time" />
            <SignalStat value={nf.format(year.trackCount)} label="songs" />
            <SignalStat value={nf.format(year.artistCount)} label="artists" />
          </View>
        </View>

        {/* Podyum + şerit */}
        {covers.length > 0 ? (
          <View style={styles.cellMosaic}>
            <Text variant="eyebrow" color={colors.textTertiary}>{"That year's faces"}</Text>
            {podiumCovers ? (
              <JourneyPodium covers={podiumCovers} accentColor={accentColor} />
            ) : null}
            {covers.length > 3 ? (
              <JourneyCoverStrip covers={covers.slice(3)} />
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={[styles.spine, { backgroundColor: accentColor }]} />
    </View>
  )
}

function SignalStat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.signalStat}>
      <Text variant="label" style={styles.signalNum}>{value}</Text>
      <Text variant="eyebrow" color={colors.textTertiary}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  block: {
    paddingHorizontal: space[4],
    paddingVertical: space[6],
  },
  yearCover: { marginBottom: space[4], gap: space[2] },
  yearHeroRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: space[3],
    flexWrap: 'wrap',
  },
  yearSerifItalic: {
    fontFamily: fontFamily.serifBoldItalic,
    fontSize: 54,
    lineHeight: 58,
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  headlineStack: {
    flex: 1,
    minWidth: 160,
    justifyContent: 'center',
    gap: 2,
  },
  milestoneHeadline: {
    fontFamily: fontFamily.socialBold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  eraChapter: {
    letterSpacing: 1.2,
    fontSize: 10,
    textTransform: 'uppercase',
  },
  tectonicBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: 6,
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginTop: space[1],
    alignSelf: 'flex-start',
  },
  tectonicDot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
  },
  tectonicText: {
    fontSize: 10,
    letterSpacing: 1.2,
    fontWeight: '700',
  },
  milestones: { marginTop: space[1], gap: space[1] },
  bento: { gap: space[3] },
  cell: {
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(22, 20, 31, 0.72)',
    gap: space[2],
  },
  cellMosaic: {
    padding: space[4],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(22, 20, 31, 0.72)',
    gap: space[2],
  },
  genreHero: {
    fontFamily: fontFamily.socialBold, fontSize: 26, lineHeight: 30, marginTop: space[1] },
  bars: { marginTop: space[3], gap: space[2] },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  barName: { width: 84, flexShrink: 0 },
  barTrack: {
    flex: 1,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    overflow: 'hidden',
  },
  barFill: { height: 8, borderRadius: radius.full },
  barPct: { width: 44, textAlign: 'right' },
  bigNum: {
    fontFamily: fontFamily.analytics, fontSize: 34, lineHeight: 38, marginTop: space[1] },
  signalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[4],
    marginTop: space[3],
  },
  signalStat: { minWidth: 64, gap: 2 },
  signalNum: { fontWeight: '700' },
  delta: { marginTop: space[2] },
  spine: {
    width: 40,
    height: 2,
    opacity: 0.4,
    marginTop: space[6],
    alignSelf: 'center',
  },
})

