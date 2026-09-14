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

  const podiumCovers =
    covers.length >= 3
      ? ([covers[0], covers[1], covers[2]] as [JourneyCover, JourneyCover, JourneyCover])
      : null

  return (
    <View style={styles.block} onLayout={onLayout}>
      <View style={styles.yearCover}>
        <View style={styles.yearHead}>
          <Text variant="num" style={styles.yearNum}>{year.year}</Text>
          {eraLabel ? (
            <Text variant="eyebrow" color={accentColor} style={styles.eraChapter}>
              {formatEraChapter(eraLabel)}
            </Text>
          ) : null}
        </View>

        {(year.isBreakpoint || microMilestones.length > 0) && (
          <View style={styles.milestones}>
            {year.isBreakpoint ? (
              <Text variant="eyebrow" color={accentColor}>Breakpoint year</Text>
            ) : null}
            {microMilestones.map((m) => (
              <Text key={m} variant="label" color={colors.textTertiary}>{m}</Text>
            ))}
          </View>
        )}
      </View>

      <View style={styles.bento}>
        {/* Tür hero */}
        <View style={styles.cell}>
          <Text variant="eyebrow" color={colors.textTertiary}>Genres you played</Text>
          {/* ⚠ §19.6 denetim boşluğu (2026-08-09 gözden geçirme): bu stil
              28px — kural "≥28px zorunlu koruma" diyor — ama `variant="heading"`
              otomatik ölçeklenen üçlüye (display/title/num) girmiyordu. Uzun
              tür adları 360px'te kırpılırdı. Ölçekleme açıkça verildi. */}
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
  yearCover: { marginBottom: space[4] },
  yearHead: { gap: space[1] },
  yearNum: {
    fontFamily: fontFamily.analytics, fontSize: 48, lineHeight: 52, letterSpacing: -1 },
  eraChapter: { letterSpacing: 1.2 },
  milestones: { marginTop: space[2], gap: space[1] },
  bento: { gap: space[3] },
  cell: {
    padding: space[4],
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
    gap: space[2],
  },
  cellMosaic: {
    padding: space[4],
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.bgElevated,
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
    backgroundColor: colors.border,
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

