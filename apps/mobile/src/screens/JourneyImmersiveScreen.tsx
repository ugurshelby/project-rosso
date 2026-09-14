import React, { useCallback, useMemo, useRef, useState } from 'react'
import {
  Animated,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  View,
  type ViewToken,
} from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { LinearGradient } from 'expo-linear-gradient'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { JourneyChapterRail } from '@/components/journey/journey-chapter-rail'
import { JourneyFinale } from '@/components/journey/journey-finale'
import { JourneyHero } from '@/components/journey/journey-hero'
import { JourneyImmersiveChrome } from '@/components/journey/journey-immersive-chrome'
import { JourneyOrigin } from '@/components/journey/journey-origin'
import { JourneyShift } from '@/components/journey/journey-shift'
import { JourneyToday } from '@/components/journey/journey-today'
import { JourneyYearSection } from '@/components/journey/journey-year-section'
import { PhaseLockedScreen } from '@/components/phase/phase-locked'
import {
  Button,
  EmptyState,
  Loading,
  PreparingState,
} from '@/components/ui'
import { useAuth } from '@/lib/auth'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { computeJourneyPeaks } from '@/lib/journey-covers'
import {
  averageMeasuredHeight,
  JOURNEY_YEAR_LIST_PERF,
  journeyLayoutsFromHeights,
  resolveJourneyScrollColors,
  shouldRenderJourneyShift,
} from '@/lib/journey-immersive-scroll'
import { enrichArcFirstTrack, findJourneyBreakpointPair } from '@/lib/journey-parse'
import {
  applyYearCharacter,
  getJourneyYearColors,
  type YearCharacter,
} from '@/lib/journey-palette'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import type { JourneyYear } from '@/lib/journey-types'
import {
  useJourneyArc,
  useJourneyYearsPackage,
  usePhaseState,
} from '@/lib/queries'
import { useRecapArchiveNavigation } from '@/navigation/recap-archive-link'
import { useImmersiveTabBar } from '@/navigation/use-immersive-tab-bar'
import type { RecapStackParams } from '@/navigation/RecapNavigator'
import { colors, space } from '@/theme/tokens'
import { haptics } from '@/theme/physics'

type Props = NativeStackScreenProps<RecapStackParams, 'JourneyImmersive'>

type YearListItem = { year: JourneyYear; index: number }


/**
 * Musical Journey immersive — web `/journey` tek uzun sahne.
 * MJ-5: yıl bölümleri FlatList sanallaştırması, reduced-motion renk snap.
 */
/*
 * FlatList `viewabilityConfig`in kimliğinin SABİT kalmasını şart koşar
 * (değişirse uyarı verip davranışı bozar). Bu nesne hiçbir prop/state'e
 * bağlı olmadığı için modül seviyesinde duruyor: `useRef(...).current`
 * ile taşımak React 19'da "render sırasında ref okuma" ihlaliydi ve
 * her render'da gereksiz bir nesne kuruyordu.
 */
const GORUNURLUK_AYARI = {
  itemVisiblePercentThreshold: 35,
  minimumViewTime: 80,
} as const

export function JourneyImmersiveScreen({ navigation }: Props) {
  useImmersiveTabBar(true)
  const insets = useSafeAreaInsets()
  const reduced = usePrefersReducedMotion()
  const { session } = useAuth()
  const userId = session?.user.id ?? ''
  const goRecapArchive = useRecapArchiveNavigation()

  const phase = usePhaseState()
  const arc = useJourneyArc()
  const pkg = useJourneyYearsPackage(12)

  const loading = phase.isLoading || arc.isLoading || pkg.isLoading
  const error = phase.isError || arc.isError || pkg.isError

  const years = pkg.data?.years ?? []
  const covers = pkg.data?.covers ?? {}
  const rawArc = arc.data

  const arcData = useMemo(() => {
    if (!rawArc) return null
    return enrichArcFirstTrack(rawArc, covers)
  }, [rawArc, covers])

  const peakPlayCount = useMemo(
    () => years.reduce((max, y) => Math.max(max, y.playCount), 0),
    [years],
  )

  const peaks = useMemo(() => computeJourneyPeaks(years), [years])

  const { breakpointYear, prevOfBreak } = useMemo(
    () => findJourneyBreakpointPair(years),
    [years],
  )

  const breakPalettes = useMemo(() => {
    if (!breakpointYear || !prevOfBreak) return null
    const breakIdx = years.findIndex((y) => y.year === breakpointYear.year)
    const prevIdx = years.findIndex((y) => y.year === prevOfBreak.year)
    if (breakIdx < 0 || prevIdx < 0) return null
    return {
      from: getJourneyYearColors(prevIdx, years.length || 1),
      to: getJourneyYearColors(breakIdx, years.length || 1),
    }
  }, [years, breakpointYear, prevOfBreak])

  const showShift = shouldRenderJourneyShift(breakpointYear, prevOfBreak, breakPalettes)

  /** Her yıl için dinamik karakterli palet (yoğunluk, keşif sıcaklığı, tür dağılımı). */
  const paletteArray = useMemo(() => {
    return years.map((y, i) => {
      const base = getJourneyYearColors(i, years.length || 1)
      const ch: YearCharacter = {
        intensity: peakPlayCount > 0 ? y.playCount / peakPlayCount : 0.5,
        discovery: y.discoveryRate,
        spread: Math.min(1, y.genreVariety / 40),
      }
      return applyYearCharacter(base, ch)
    })
  }, [years, peakPlayCount])

  /** Üst chrome (hero, origin, rail) — scroll renk geçişinde titremesin. */
  const headerAccent = paletteArray[0]?.accent ?? colors.accent

  const listData = useMemo<YearListItem[]>(
    () => years.map((year, index) => ({ year, index })),
    [years],
  )

  const [scrollColors, setScrollColors] = useState(() =>
    getJourneyYearColors(0, years.length || 1),
  )
  const [activeYear, setActiveYear] = useState<number>(() => years[0]?.year ?? 0)

  const itemHeights = useRef<Map<number, number>>(new Map())
  const headerHeightRef = useRef(0)
  const avgItemHeightRef = useRef(900)
  const listRef = useRef<FlatList<YearListItem>>(null)
  const viewportHeight = useRef(0)
  const scrollY = useRef(0)
  const lastScrollY = useRef(0)
  const viewableIndexRef = useRef(0)

  /** Scroll-Aware Floating HUD animasyonu */
  const hudTranslateY = useRef(new Animated.Value(0)).current
  const isHudHidden = useRef(false)

  const animateHud = useCallback(
    (hidden: boolean) => {
      if (reduced) return
      if (isHudHidden.current === hidden) return
      isHudHidden.current = hidden
      Animated.spring(hudTranslateY, {
        toValue: hidden ? -100 : 0,
        damping: 20,
        stiffness: 220,
        mass: 0.8,
        useNativeDriver: true,
      }).start()
    },
    [hudTranslateY, reduced],
  )

  const vibeCardId = useMemo(
    () => matchVibeCard(null, userId || 'journey'),
    [userId],
  )

  const totalPlays = useMemo(
    () => years.reduce((s, y) => s + y.playCount, 0),
    [years],
  )

  const journeyStartYear = useMemo(() => {
    if (!arcData?.firstTrack.playedAt) return years[0]?.year ?? new Date().getFullYear()
    const y = new Date(arcData.firstTrack.playedAt).getFullYear()
    return Number.isFinite(y) ? y : (years[0]?.year ?? new Date().getFullYear())
  }, [arcData, years])

  const journeyEndYear = years[years.length - 1]?.year ?? new Date().getFullYear()

  const chromeOffset = insets.top + 96
  const listPadding = {
    paddingTop: insets.top + 104,
    paddingBottom: insets.bottom + space[16],
  }

  const syncScrollState = useCallback(
    (offsetY: number) => {
      if (years.length === 0) return

      const orderedHeights = years.map((y) => itemHeights.current.get(y.year) ?? 0)
      const measured = orderedHeights.filter((h) => h > 0)
      avgItemHeightRef.current = averageMeasuredHeight(measured)

      const layoutsFromHeights = journeyLayoutsFromHeights(
        measured.length === years.length ? orderedHeights : measured,
        headerHeightRef.current,
      )
      const layoutMap =
        measured.length === years.length ? layoutsFromHeights : []

      const nextColors = resolveJourneyScrollColors(
        offsetY,
        viewportHeight.current,
        layoutMap,
        paletteArray,
        headerHeightRef.current,
        avgItemHeightRef.current,
        years.length,
        reduced,
      )
      setScrollColors((prev) =>
        prev.from === nextColors.from && prev.to === nextColors.to && prev.accent === nextColors.accent
          ? prev
          : nextColors,
      )
    },
    [years, paletteArray, reduced],
  )

  const onYearItemLayout = useCallback((year: number, height: number) => {
    itemHeights.current.set(year, height)
    const heights = years
      .map((y) => itemHeights.current.get(y.year) ?? 0)
      .filter((h) => h > 0)
    avgItemHeightRef.current = averageMeasuredHeight(heights)
  }, [years])

  const onHeaderLayout = useCallback((e: LayoutChangeEvent) => {
    headerHeightRef.current = e.nativeEvent.layout.height
  }, [])

  const onScrollViewLayout = useCallback((e: LayoutChangeEvent) => {
    viewportHeight.current = e.nativeEvent.layout.height
  }, [])

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const currentY = e.nativeEvent.contentOffset.y
      const diff = currentY - lastScrollY.current
      scrollY.current = currentY

      if (currentY > 120 && diff > 10) {
        // Aşağı kaydırma — HUD yumuşakça ekran dışına çekilir
        animateHud(true)
      } else if (diff < -8 || currentY < 60) {
        // Yukarı kaydırma veya zirve — yay fiziğiyle geri döner
        animateHud(false)
      }

      lastScrollY.current = currentY
      syncScrollState(currentY)
    },
    [animateHud, syncScrollState],
  )

  const onScrollEndDrag = useCallback(() => {
    animateHud(false)
  }, [animateHud])

  const onMomentumScrollEnd = useCallback(() => {
    animateHud(false)
  }, [animateHud])

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<YearListItem>[] }) => {
      const primary = viewableItems.find((v) => v.isViewable)
      if (primary?.index != null) {
        viewableIndexRef.current = primary.index
        const y = years[primary.index]?.year
        if (y) {
          setActiveYear((onceki) => {
            if (onceki !== y) haptics.selection()
            return y
          })
        }
      }
    },
    [years],
  )

  const scrollToYear = useCallback(
    (year: number) => {
      const idx = years.findIndex((y) => y.year === year)
      if (idx < 0 || !listRef.current) return
      listRef.current.scrollToIndex({
        index: idx,
        viewOffset: chromeOffset,
        animated: !reduced,
      })
      viewableIndexRef.current = idx
      setActiveYear(year)
      if (reduced) {
        setScrollColors(paletteArray[idx] ?? getJourneyYearColors(0, years.length || 1))
      }
    },
    [years, chromeOffset, reduced, paletteArray],
  )

  const onScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      listRef.current?.scrollToOffset({
        offset: Math.max(0, info.averageItemLength * info.index),
        animated: !reduced,
      })
      const targetYear = years[info.index]?.year
      if (targetYear) {
        setTimeout(() => scrollToYear(targetYear), 120)
      }
    },
    [years, reduced, scrollToYear],
  )

  const refetchAll = () => {
    void phase.refetch()
    void arc.refetch()
    void pkg.refetch()
  }

  const listHeader = useMemo(() => {
    if (!arcData) return null
    return (
      <View onLayout={onHeaderLayout}>
        <JourneyHero
          vibeCardId={vibeCardId}
          userSeed={userId}
          accentColor={headerAccent}
          startYear={journeyStartYear}
          endYear={journeyEndYear}
        />
        <JourneyOrigin
          arc={arcData}
          totalPlays={totalPlays}
          journeyStartYear={journeyStartYear}
          journeyEndYear={journeyEndYear}
          accentColor={headerAccent}
        />
      </View>
    )
  }, [
    arcData,
    journeyEndYear,
    journeyStartYear,
    onHeaderLayout,
    headerAccent,
    totalPlays,
    userId,
    vibeCardId,
  ])

  const listFooter = useMemo(() => {
    if (!arcData) return null
    return (
      <View>
        {showShift && breakpointYear && prevOfBreak && breakPalettes ? (
          <JourneyShift
            prevOfBreak={prevOfBreak}
            breakpointYear={breakpointYear}
            fromAccent={breakPalettes.from.accent}
            toAccent={breakPalettes.to.accent}
          />
        ) : null}
        <JourneyToday arc={arcData} accentColor={scrollColors.accent} />
        <JourneyFinale accentColor={scrollColors.accent} onRecapArchive={goRecapArchive} />
      </View>
    )
  }, [
    arcData,
    breakpointYear,
    breakPalettes,
    goRecapArchive,
    prevOfBreak,
    scrollColors.accent,
    showShift,
  ])

  const renderYearItem = useCallback(
    ({ item }: { item: YearListItem }) => {
      const prevYear = item.index > 0 ? years[item.index - 1] : null
      return (
        <View
          onLayout={(e) => onYearItemLayout(item.year.year, e.nativeEvent.layout.height)}
        >
          <JourneyYearSection
            year={item.year}
            prevYear={prevYear}
            covers={covers[item.year.year] ?? []}
            peaks={peaks}
            peakPlayCount={peakPlayCount}
            accentColor={scrollColors.accent}
          />
        </View>
      )
    },
    [covers, onYearItemLayout, peakPlayCount, peaks, scrollColors.accent, years],
  )

  if (loading) {
    return (
      <View style={styles.centered}>
        <Loading />
      </View>
    )
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <EmptyState
          tone="error"
          title="Could not load Journey"
          body="Check your connection and try again."
          action="Try again"
          onAction={refetchAll}
        />
      </View>
    )
  }

  if (phase.data && !phase.data.capabilities.canSeeJourney) {
    return (
      <PhaseLockedScreen
        title="Musical Journey"
        requiredPhase={3}
        currentPhase={phase.data.phase}
        partialPhase4={phase.data.partialPhase4}
      />
    )
  }

  if (!pkg.data) {
    return (
      <View style={styles.centered}>
        <PreparingState what="Your Journey" />
        <Button label="Back to Recap archive" onPress={goRecapArchive} style={{ marginTop: space[6] }} />
      </View>
    )
  }

  if (!arcData || years.length === 0) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="trail-sign-outline"
          title="Not enough listening yet"
          body="Your Journey needs a little more music first."
          action="Back to Recap archive"
          onAction={goRecapArchive}
        />
      </View>
    )
  }

  return (
    <View style={styles.root} onLayout={onScrollViewLayout}>
      <LinearGradient
        colors={
          reduced
            ? [scrollColors.from, scrollColors.from]
            : [scrollColors.from, scrollColors.to]
        }
        style={StyleSheet.absoluteFill}
      />

      {/* Sabit Minimal Üst Chrome (Geri ve Arşiv Butonları) */}
      <View style={[styles.chromeContainer, { paddingTop: insets.top }]} pointerEvents="box-none">
        <JourneyImmersiveChrome
          onClose={() => navigation.goBack()}
          onRecapArchive={goRecapArchive}
        />
      </View>

      {/* Yüzen Scroll-Aware Liquid Glass Yıl Barı (HUD) */}
      <Animated.View
        style={[
          styles.floatingHud,
          {
            top: insets.top + 48,
            transform: [{ translateY: hudTranslateY }],
          },
        ]}
      >
        <JourneyChapterRail
          years={years}
          activeYear={activeYear}
          accentColor={headerAccent}
          onYearSelect={scrollToYear}
        />
      </Animated.View>

      <Animated.FlatList
        ref={listRef}
        data={listData}
        keyExtractor={(item) => String(item.year.year)}
        renderItem={renderYearItem}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
        scrollEventThrottle={16}
        contentContainerStyle={{
          paddingTop: listPadding.paddingTop,
          paddingBottom: listPadding.paddingBottom,
        }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={GORUNURLUK_AYARI}
        onScrollToIndexFailed={onScrollToIndexFailed}
        initialNumToRender={JOURNEY_YEAR_LIST_PERF.initialNumToRender}
        maxToRenderPerBatch={JOURNEY_YEAR_LIST_PERF.maxToRenderPerBatch}
        windowSize={JOURNEY_YEAR_LIST_PERF.windowSize}
        removeClippedSubviews={JOURNEY_YEAR_LIST_PERF.removeClippedSubviews}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  centered: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    paddingHorizontal: space[5],
  },
  chromeContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
  },
  floatingHud: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 20,
  },
})

