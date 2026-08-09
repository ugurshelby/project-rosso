import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapSoundscape } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { soundscapeAtmosphereLabel, soundscapeHourLabel } from '@/lib/recap-soundscape'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

export function RecapSoundscapeCard({ data }: { data: RecapSoundscape }) {
  const reduced = usePrefersReducedMotion()
  const hours = Array.from({ length: 24 }, (_, i) => Math.max(0, data.hourly[i] ?? 0))
  const max = Math.max(1, ...hours)
  const peak = ((data.peak_hour % 24) + 24) % 24
  const rangeStart = soundscapeHourLabel(peak - 1)
  const rangeEnd = soundscapeHourLabel(peak + 1)

  const headOpacity = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.timing(headOpacity, { toValue: 1, duration: 400, useNativeDriver: true }).start()
  }, [reduced, headOpacity])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Animated.View style={[styles.head, { opacity: headOpacity }]}>
        <Text style={styles.eyebrow}>EN YOĞUN SAATLERİN</Text>
        <RecapBigText style={styles.range}>
          {rangeStart}
          <Text style={styles.rangeDash}> — </Text>
          {rangeEnd}
        </RecapBigText>
        <Text style={styles.atmosphere}>{soundscapeAtmosphereLabel(peak)}</Text>
      </Animated.View>

      <View style={styles.horizon}>
        <View style={styles.horizonLine} />
        <View style={[styles.horizonGlow, { left: `${((peak + 0.5) / 24) * 100}%` }]} />
        <View style={styles.columns}>
          {hours.map((v, h) => {
            const ratio = v / max
            const isPeak = h === peak
            return (
              <SoundscapeColumn
                key={h}
                ratio={ratio}
                isPeak={isPeak}
                delay={h * 12}
                reduced={reduced}
              />
            )
          })}
        </View>
        <View style={styles.ticks}>
          <Text style={styles.tick}>00</Text>
          <Text style={styles.tick}>06</Text>
          <Text style={styles.tick}>12</Text>
          <Text style={styles.tick}>18</Text>
        </View>
      </View>
    </RecapCardFrame>
  )
}

function SoundscapeColumn({
  ratio,
  isPeak,
  delay,
  reduced,
}: {
  ratio: number
  isPeak: boolean
  delay: number
  reduced: boolean
}) {
  const scaleY = useRef(new Animated.Value(reduced ? 1 : 0)).current

  useEffect(() => {
    if (reduced) return
    Animated.spring(scaleY, {
      toValue: 1,
      stiffness: 260,
      damping: 30,
      delay,
      useNativeDriver: true,
    }).start()
  }, [reduced, delay, scaleY])

  const barHeight = 4 + ratio * 96

  return (
    <View style={styles.columnWrap}>
      <Animated.View
        style={[
          styles.column,
          isPeak && styles.columnPeak,
          { height: barHeight, transform: [{ scaleY }] },
        ]}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  head: { marginBottom: space[6] },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[2],
  },
  range: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  rangeDash: { color: colors.textTertiary },
  atmosphere: {
    fontSize: fontSize.xs,
    fontWeight: '700',
    letterSpacing: 0.14,
    color: colors.accentHover,
    marginTop: space[2],
  },
  horizon: {
    flex: 1,
    minHeight: 120,
    justifyContent: 'flex-end',
  },
  horizonLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 28,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  horizonGlow: {
    position: 'absolute',
    bottom: 20,
    width: 48,
    height: 48,
    marginLeft: -24,
    borderRadius: 24,
    backgroundColor: colors.accent,
    opacity: 0.2,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 100,
    gap: 2,
    marginBottom: space[6],
  },
  columnWrap: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  column: {
    width: '100%',
    minHeight: 4,
    backgroundColor: 'rgba(124, 92, 255, 0.35)',
    borderTopLeftRadius: 2,
    borderTopRightRadius: 2,
  },
  columnPeak: {
    backgroundColor: 'rgba(124, 92, 255, 0.75)',
  },
  ticks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tick: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.textTertiary,
    letterSpacing: 0.08,
  },
})
