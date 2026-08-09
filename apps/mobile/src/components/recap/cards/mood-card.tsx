import React, { useEffect, useRef } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import { RecapBigText } from '../recap-big-text'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { recapCardChrome } from '../recap-card-chrome'
import type { RecapMood } from '@/lib/recap-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { colors, fontSize, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

const MOODS = [
  { key: 'party' as const, label: 'COŞKU', color: colors.accent },
  { key: 'love' as const, label: 'SEVGİ', color: '#f472b6' },
  { key: 'sad' as const, label: 'HÜZÜN', color: '#60a5fa' },
  { key: 'angry' as const, label: 'ÖFKE', color: '#f87171' },
]

export function RecapMoodCard({ data }: { data: RecapMood }) {
  const reduced = usePrefersReducedMotion()
  const values = MOODS.map((m) => ({ ...m, value: data[m.key] }))
  const sorted = [...values].sort((a, b) => b.value - a.value)
  const dominant = sorted[0]
  const max = Math.max(...values.map((v) => v.value), 1)

  const opacity = useRef(new Animated.Value(reduced ? 1 : 0)).current
  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.head}>
          <Text style={styles.eyebrow}>DİNLEDİĞİN DUYGULAR</Text>
          <RecapBigText style={styles.dominant}>{dominant.label}</RecapBigText>
          <RecapBigText style={styles.dominantPct}>
            {dominant.value.toFixed(0)}
            <Text style={styles.pctSign}>%</Text>
          </RecapBigText>
        </View>

        <View style={styles.bars}>
          {sorted.map((m) => (
            <View key={m.key} style={styles.barRow}>
              <Text style={styles.barLabel}>{m.label}</Text>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${(m.value / max) * 100}%`,
                      backgroundColor: m.color,
                    },
                  ]}
                />
              </View>
              <Text style={styles.barPct}>{m.value.toFixed(0)}%</Text>
            </View>
          ))}
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  head: { marginBottom: space[8] },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
    marginBottom: space[2],
  },
  dominant: {
    fontFamily: fontFamily.display,
    fontSize: 40,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  dominantPct: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    color: colors.textSecondary,
    marginTop: space[1],
  },
  pctSign: { fontSize: fontSize.lg, color: colors.textTertiary },
  bars: { gap: space[4] },
  barRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
  barLabel: {
    width: 52,
    fontSize: fontSize.xs,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  barTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 4,
  },
  barPct: {
    width: 36,
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: colors.textTertiary,
    textAlign: 'right',
  },
})
