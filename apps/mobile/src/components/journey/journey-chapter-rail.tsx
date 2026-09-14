import React, { useEffect, useRef } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { BlurView } from '@/components/ui/blur-view'
import { Text } from '@/components/ui'
import type { JourneyYear } from '@/lib/journey-types'
import { colors, radius, space } from '@/theme/tokens'
import { haptics } from '@/theme/physics'

/**
 * Liquid Glass Yüzen HUD — Floating Year Navigation Capsule.
 * Apple HIG cam katmanı (BlurView + rgba(16, 14, 26, 0.70) + StyleSheet.hairlineWidth).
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
      // Center the active year pill horizontally within the capsule
      scrollRef.current.scrollTo({
        x: Math.max(0, layout.x - 130),
        animated: true,
      })
    }
  }, [activeYear])

  return (
    <View style={styles.hudWrapper} accessibilityRole="tablist" accessibilityLabel="Years HUD">
      <BlurView
        intensity={24}
        tint="dark"
        fallbackColor="rgba(16, 14, 26, 0.85)"
        style={styles.capsuleBlur}
      >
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
                  onPressIn={() => {
                    if (!isActive) haptics.selection()
                  }}
                  onPress={() => onYearSelect(y.year)}
                  onLayout={(e) => {
                    itemLayouts.current.set(y.year, {
                      x: e.nativeEvent.layout.x,
                      width: e.nativeEvent.layout.width,
                    })
                  }}
                  style={[
                    styles.chapter,
                    isActive && [
                      styles.chapterActive,
                      {
                        backgroundColor: 'rgba(255, 255, 255, 0.10)',
                        borderColor: `${accentColor}80`,
                      },
                    ],
                    isBreak && styles.chapterBreak,
                  ]}
                >
                  <Text
                    variant="eyebrow"
                    color={isActive ? '#FFFFFF' : colors.textSecondary}
                    style={[
                      styles.chapterYear,
                      isActive && { fontWeight: '700', color: accentColor },
                    ]}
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
      </BlurView>
    </View>
  )
}

const styles = StyleSheet.create({
  hudWrapper: {
    marginHorizontal: space[4],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  capsuleBlur: {
    borderRadius: radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
    backgroundColor: 'rgba(16, 14, 26, 0.70)',
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
    paddingVertical: 4,
  },
  chapter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 34,
    minWidth: 46,
    paddingHorizontal: space[3],
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chapterActive: {
    borderWidth: 1,
  },
  chapterBreak: {},
  chapterYear: {
    letterSpacing: 0.8,
    fontSize: 12,
  },
  breakDot: {
    width: 5,
    height: 5,
    borderRadius: radius.full,
  },
  spine: {
    width: 6,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
})

