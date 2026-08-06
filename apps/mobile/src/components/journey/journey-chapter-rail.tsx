import React from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Text } from '@/components/ui'
import type { JourneyYear } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Yıl şeridi — tıklanınca ilgili bölüme scroll (web JourneyChapterRail).
 */
export function JourneyChapterRail({
  years,
  activeYear,
  accentColor,
  onYearSelect,
}: {
  years: JourneyYear[]
  activeYear: number
  accentColor: string
  onYearSelect: (year: number) => void
}) {
  return (
    <View style={styles.rail} accessibilityRole="tablist" accessibilityLabel="Yıllar">
      <View style={styles.capsule}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.track}
        >
          {years.map((y, i) => {
            const isActive = y.year === activeYear
            const isBreak = y.isBreakpoint
            return (
              <React.Fragment key={y.year}>
                <Pressable
                  accessibilityRole="tab"
                  accessibilityLabel={`${y.year} yılına git`}
                  accessibilityState={{ selected: isActive }}
                  onPress={() => onYearSelect(y.year)}
                  style={[
                    styles.chapter,
                    isActive && { borderColor: accentColor, backgroundColor: colors.accentSubtle },
                    isBreak && styles.chapterBreak,
                  ]}
                >
                  <Text
                    variant="eyebrow"
                    color={isActive ? accentColor : colors.textSecondary}
                    style={styles.chapterYear}
                  >
                    {y.year}
                  </Text>
                  {isBreak ? (
                    <View style={[styles.breakDot, { backgroundColor: accentColor }]} />
                  ) : null}
                </Pressable>
                {i < years.length - 1 ? <View style={styles.spine} /> : null}
              </React.Fragment>
            )
          })}
        </ScrollView>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  rail: {
    paddingVertical: space[2],
    paddingHorizontal: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    backgroundColor: 'rgba(10, 9, 16, 0.82)',
  },
  capsule: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceHi,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
    paddingVertical: space[1],
    gap: 0,
  },
  chapter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    minHeight: 44,
    minWidth: 44,
    paddingHorizontal: space[3],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chapterBreak: {},
  chapterYear: { letterSpacing: 0.5 },
  breakDot: {
    width: 6,
    height: 6,
    borderRadius: radius.full,
  },
  spine: {
    width: 12,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
})
