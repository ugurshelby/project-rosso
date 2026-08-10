import React, { useEffect, useMemo } from 'react'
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
  { key: 'party' as const, label: 'COŞKU' },
  { key: 'love' as const, label: 'SEVGİ' },
  { key: 'sad' as const, label: 'HÜZÜN' },
  { key: 'angry' as const, label: 'ÖFKE' },
] as const

export function RecapMoodCard({ data }: { data: RecapMood }) {
  const reduced = usePrefersReducedMotion()
  const values = MOODS.map((m) => ({ ...m, value: data[m.key] }))
  const sorted = [...values].sort((a, b) => b.value - a.value)
  const dominant = sorted[0]!
  const others = sorted.slice(1)
  const max = Math.max(...values.map((v) => v.value), 1)

  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])
  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame style={recapCardChrome.pad}>
      <RecapCardGlow />
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>DİNLEDİĞİN DUYGULAR</Text>
          <View style={styles.orbHero}>
            <Text style={styles.orbLabel}>{dominant.label}</Text>
            <RecapBigText style={styles.orbPct}>{dominant.value.toFixed(0)}%</RecapBigText>
          </View>
        </View>

        <View style={styles.orbit}>
          {others.map((m) => {
            const scale = 0.55 + (m.value / max) * 0.45
            const size = 72 * scale
            return (
              <View key={m.key} style={[styles.orb, { width: size, height: size }]}>
                <Text style={styles.orbLabel}>{m.label}</Text>
                <Text style={styles.orbPctSm}>{m.value.toFixed(0)}%</Text>
              </View>
            )
          })}
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: space[4],
  },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[4],
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.4,
    color: colors.textTertiary,
  },
  orbHero: {
    width: 148,
    height: 148,
    borderRadius: 74,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    backgroundColor: 'rgba(124,92,255,0.12)',
  },
  orbit: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: space[4],
    paddingBottom: space[2],
  },
  orb: {
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  orbLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: colors.textSecondary,
  },
  orbPct: {
    fontFamily: fontFamily.display,
    fontSize: 36,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  orbPctSm: {
    fontFamily: fontFamily.display,
    fontSize: fontSize.lg,
    fontWeight: '800',
    color: colors.textSecondary,
  },
})
