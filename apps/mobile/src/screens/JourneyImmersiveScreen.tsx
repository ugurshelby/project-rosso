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
  journeyChromeOffset,
  journeyImmersivePadding,
  JOURNEY_YEAR_LIST_PERF,
  journeyLayoutsFromHeights,
  resolveJourneyScrollColors,
  shouldRenderJourneyShift,
} from '@/lib/journey-immersive-scroll'
import { enrichArcFirstTrack, findJourneyBreakpointPair } from '@/lib/journey-parse'
import { getJourneyYearColors } from '@/lib/journey-palette'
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

const RAIL_OFFSET = 52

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

  const paletteArray = useMemo(
    () => years.map((_, i) => getJourneyYearColors(i, years.length || 1)),
    [years],
  )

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
  const viewableIndexRef = useRef(0)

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

  const chromeTop = insets.top + space[12]
  const chromeOffset = journeyChromeOffset(insets.top, RAIL_OFFSET, space[4])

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
      scrollY.current = e.nativeEvent.contentOffset.y
      syncScrollState(scrollY.current)
    },
    [syncScrollState],
  )

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<YearListItem>[] }) => {
      const primary = viewableItems.find((v) => v.isViewable)
      if (primary?.index != null) {
        viewableIndexRef.current = primary.index
        const y = years[primary.index]?.year
        if (y) {
          /*
           * 🔴 K4 (2026-08-14) — YIL EŞİĞİ. Journey'de yıl değişimi
           *    anlatının bölüm geçişidir (`physics.ts` ② sınıfı: eşik).
           *    Kullanıcı kaydırırken ekrana bakıyor olsa bile, dokunsal
           *    işaret "bir dönemi geride bıraktın" der — Journey'nin
           *    çekirdek fikri tam olarak budur
           *    ([[rosso-journey-pattern-recognition-cekirdek]]).
           *
           * ⚠ Yalnız GERÇEKTEN değiştiğinde: `onViewableItemsChanged` aynı
           *   yıl için tekrar tekrar tetiklenebilir; her çağrıda titretmek
           *   kaydırma boyunca sürekli titreşim üretirdi (§13.3 Utility).
           */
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

  const listPadding = journeyImmersivePadding(chromeTop, RAIL_OFFSET, insets.bottom, space[16])

  const listHeader = useMemo(() => {
    if (!arcData) return null
    return (
      <View onLayout={onHeaderLayout}>
        <JourneyHero
          vibeCardId={vibeCardId}
          userSeed={userId}
          accentColor={headerAccent}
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
    scrollColors.accent,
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
          title="Yolculuk yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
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
        <PreparingState what="Yolculuğun" />
        <Button label="Recap arşivine dön" onPress={goRecapArchive} style={{ marginTop: space[6] }} />
      </View>
    )
  }

  if (!arcData || years.length === 0) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="trail-sign-outline"
          title="Henüz yeterli dinleme yok"
          body="Yolculuğun için biraz daha müzik birikmesi gerekiyor."
          action="Recap arşivine dön"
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

      <JourneyImmersiveChrome
        topInset={insets.top}
        onClose={() => navigation.goBack()}
        onRecapArchive={goRecapArchive}
      />

      <View style={[styles.railWrap, { top: chromeTop }]}>
        <JourneyChapterRail
          years={years}
          activeYear={activeYear}
          accentColor={headerAccent}
          onYearSelect={scrollToYear}
        />
      </View>

      <Animated.FlatList
        ref={listRef}
        data={listData}
        keyExtractor={(item) => String(item.year.year)}
        renderItem={renderYearItem}
        ListHeaderComponent={listHeader}
        ListFooterComponent={listFooter}
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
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
  railWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 15,
  },
})
