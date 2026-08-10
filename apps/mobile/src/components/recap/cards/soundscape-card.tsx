import React from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame } from '../recap-card-frame'
import type { RecapSoundscape } from '@/lib/recap-types'
import {
  SOUNDSCAPE_TICK_HOURS,
  normalizeSoundscapeHourly,
  soundscapeAtmosphereLabel,
  soundscapeBarMetrics,
  soundscapePeakMarkerLeft,
  soundscapePeakRange,
  soundscapeTickPosition,
} from '@/lib/recap-soundscape'
import { trUpper } from '@/lib/tr-case'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const CHART_PAD = space[5]
const BAR_GAP = 1
const CHART_MIN_HEIGHT = 140

export function RecapSoundscapeCard({ data }: { data: RecapSoundscape }) {
  const { width } = useWindowDimensions()
  const hours = normalizeSoundscapeHourly(data.hourly)
  const max = Math.max(1, ...hours)
  const peak = ((data.peak_hour % 24) + 24) % 24
  const { start: rangeStart, end: rangeEnd } = soundscapePeakRange(peak)
  const { barWidth } = soundscapeBarMetrics(width, CHART_PAD, BAR_GAP)
  const peakMarkerLeft = soundscapePeakMarkerLeft(peak, CHART_PAD, barWidth, BAR_GAP)
  const chartInnerWidth = barWidth * 24 + BAR_GAP * 23

  return (
    <RecapCardFrame backgroundColor={colors.bg}>
      <View style={styles.frame}>
        <View style={styles.head}>
          <Text style={styles.eyebrow}>{trUpper('en yoğun saatlerin')}</Text>
          <RecapBigText style={styles.range} minScale={0.55}>
            {`${rangeStart} — ${rangeEnd}`}
          </RecapBigText>
          <Text style={styles.atmosphere}>{soundscapeAtmosphereLabel(peak)}</Text>
        </View>

        <View style={styles.horizon}>
          <View style={[styles.horizonLine, { width: chartInnerWidth }]} />
          <View
            style={[
              styles.horizonGlow,
              { left: peakMarkerLeft - 20, width: 40 },
            ]}
          />

          <View style={[styles.columns, { width: chartInnerWidth, minHeight: CHART_MIN_HEIGHT }]}>
            {hours.map((v, h) => {
              const ratio = v / max
              const barHeight = Math.max(6, ratio * CHART_MIN_HEIGHT)
              const isPeak = h === peak
              const inBand = h >= peak - 1 && h <= peak + 1
              return (
                <View
                  key={h}
                  style={[
                    styles.columnWrap,
                    { width: barWidth, marginRight: h < 23 ? BAR_GAP : 0 },
                  ]}
                >
                  <View
                    style={[
                      styles.column,
                      inBand && styles.columnBand,
                      isPeak && styles.columnPeak,
                      { height: barHeight },
                    ]}
                  />
                </View>
              )
            })}
          </View>

          <View style={[styles.ticks, { width: chartInnerWidth }]}>
            {SOUNDSCAPE_TICK_HOURS.map((h) => (
              <Text
                key={h}
                style={[
                  styles.tick,
                  { left: `${soundscapeTickPosition(h)}%` },
                ]}
              >
                {String(h).padStart(2, '0')}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    minHeight: 0,
  },
  head: {
    paddingHorizontal: CHART_PAD,
    paddingTop: space[2],
    paddingBottom: space[4],
    alignItems: 'center',
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[2],
    textAlign: 'center',
  },
  range: {
    fontFamily: fontFamily.display,
    fontSize: 34,
    color: colors.textPrimary,
    letterSpacing: -1,
    textAlign: 'center',
    width: '100%',
  },
  atmosphere: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.14,
    color: colors.accentHover,
    marginTop: space[2],
    textAlign: 'center',
  },
  horizon: {
    flex: 1,
    minHeight: CHART_MIN_HEIGHT + 48,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: space[6],
  },
  horizonLine: {
    position: 'absolute',
    bottom: 36,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  horizonGlow: {
    position: 'absolute',
    bottom: 28,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    opacity: 0.18,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 40,
  },
  columnWrap: {
    justifyContent: 'flex-end',
    height: CHART_MIN_HEIGHT,
  },
  column: {
    width: '100%',
    backgroundColor: 'rgba(124, 92, 255, 0.28)',
    borderTopLeftRadius: 1,
    borderTopRightRadius: 1,
  },
  columnBand: {
    backgroundColor: 'rgba(124, 92, 255, 0.42)',
  },
  columnPeak: {
    backgroundColor: 'rgba(124, 92, 255, 0.78)',
  },
  ticks: {
    position: 'absolute',
    bottom: space[2],
    height: 16,
  },
  tick: {
    position: 'absolute',
    transform: [{ translateX: -8 }],
    fontSize: 9,
    fontWeight: '600',
    color: colors.textTertiary,
    letterSpacing: 0.06,
    width: 20,
    textAlign: 'center',
  },
})
