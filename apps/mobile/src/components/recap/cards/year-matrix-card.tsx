import React, { useEffect, useMemo } from 'react'
import { Animated, StyleSheet, View } from 'react-native'
import { RecapCardFrame, RecapCardGlow } from '../recap-card-frame'
import { RecapBigText } from '../recap-big-text'
import { RecapStatGrid } from '../recap-stat-grid'
import type { RecapYearMatrix } from '@/lib/recap-types'
import type { RecapStatCellData } from '@/lib/recap-stat-types'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { formatNumber } from '@/lib/format'
import { trUpper } from '@/lib/tr-case'
import { colors, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

function fmt(v: number | null): string {
  return v === null ? '—' : formatNumber(v)
}

function buildStatCells(data: RecapYearMatrix): RecapStatCellData[] {
  const cells: RecapStatCellData[] = []
  if (data.newArtists !== null) {
    cells.push({ value: fmt(data.newArtists), label: 'yeni sanatçı' })
  }
  if (data.streakDays !== null) {
    cells.push({ value: fmt(data.streakDays), label: 'gün seri' })
  }
  if (data.peakDayLabel) {
    cells.push({ value: data.peakDayLabel, label: 'zirve gün' })
  }
  return cells
}

export function RecapYearMatrixCard({
  data,
  periodLabel,
}: {
  data: RecapYearMatrix
  periodLabel?: string
}) {
  const reduced = usePrefersReducedMotion()
  const eyebrow = periodLabel?.toLocaleUpperCase('tr-TR') ?? 'YIL ÖZETİ'
  const statCells = useMemo(() => buildStatCells(data), [data])
  const opacity = useMemo(() => new Animated.Value(reduced ? 1 : 0), [reduced])

  useEffect(() => {
    if (reduced) return
    Animated.timing(opacity, { toValue: 1, duration: 320, useNativeDriver: true }).start()
  }, [reduced, opacity])

  return (
    <RecapCardFrame>
      <RecapCardGlow />
      <Animated.View style={[styles.content, { opacity }]}>
        <View style={styles.poster}>
          <View style={styles.eyebrowRow}>
            <View style={styles.eyebrowRule} />
            <RecapBigText style={styles.eyebrow}>{eyebrow}</RecapBigText>
            <View style={styles.eyebrowRule} />
          </View>

          <View style={styles.heroStack}>
            <View style={styles.hero}>
              <RecapBigText style={styles.heroValue} minScale={0.45}>
                {fmt(data.minutes)}
              </RecapBigText>
              <RecapBigText style={styles.heroUnit}>{trUpper('dakika')}</RecapBigText>
            </View>
            <View style={styles.heroHorizon} />
          </View>

          <RecapStatGrid cells={statCells} animate={false} />
        </View>
      </Animated.View>
    </RecapCardFrame>
  )
}

const styles = StyleSheet.create({
  content: { flex: 1 },
  poster: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: space[6],
    gap: space[6],
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    width: '80%',
    maxWidth: 280,
  },
  eyebrowRule: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 2.4,
    color: colors.textTertiary,
  },
  heroStack: {
    alignItems: 'center',
    width: '100%',
  },
  hero: {
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[2],
  },
  heroValue: {
    fontFamily: fontFamily.display,
    fontSize: 56,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -2,
    textAlign: 'center',
  },
  heroUnit: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 3,
    color: colors.textTertiary,
  },
  heroHorizon: {
    width: 72,
    height: 2,
    marginTop: space[4],
    backgroundColor: 'rgba(255,255,255,0.35)',
    borderRadius: 1,
  },
})
