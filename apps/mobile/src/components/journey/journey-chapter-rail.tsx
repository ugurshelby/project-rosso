import React, { useEffect, useRef } from 'react'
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
  const scrollRef = useRef<ScrollView>(null)
  const itemLayouts = useRef<Map<number, { x: number; width: number }>>(new Map())

  useEffect(() => {
    const layout = itemLayouts.current.get(activeYear)
    if (layout && scrollRef.current) {
      // Center the active pill horizontally
      scrollRef.current.scrollTo({
        x: Math.max(0, layout.x - 120),
        animated: true,
      })
    }
  }, [activeYear])

  return (
    <View style={styles.rail} accessibilityRole="tablist" accessibilityLabel="Years">
      <View style={styles.capsule}>
        <ScrollView
          ref={scrollRef}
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
                  accessibilityLabel={`Go to ${y.year}`}
                  accessibilityState={{ selected: isActive }}
                  onPress={() => onYearSelect(y.year)}
                  onLayout={(e) => {
                    itemLayouts.current.set(y.year, {
                      x: e.nativeEvent.layout.x,
                      width: e.nativeEvent.layout.width,
                    })
                  }}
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
    paddingHorizontal: space[3],
  },
  capsule: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.borderStrong,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceHi,
    overflow: 'hidden',
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
    paddingVertical: 3,
    gap: 0,
  },
  chapter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    minHeight: 36,
    minWidth: 40,
    paddingHorizontal: space[3],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chapterBreak: {},
  chapterYear: { letterSpacing: 0.5, fontSize: 11 },
  breakDot: {
    width: 5,
    height: 5,
    borderRadius: radius.full,
  },
  spine: {
    width: 8,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
})

