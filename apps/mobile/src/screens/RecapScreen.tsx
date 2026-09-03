import React, { useMemo } from 'react'
import {
  RefreshControl,
  SectionList,
  StyleSheet,
  View,
  type SectionListData,
} from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Ionicons } from '@expo/vector-icons'
import { PhaseLockedScreen } from '@/components/phase/phase-locked'
import { RecapCoverThumb } from '@/components/recap/recap-cover-thumb'
import { RecapFeaturedCard } from '@/components/recap/recap-featured-card'
import {
  EmptyState,
  FadeIn,
  Loading,
  PressableCard,
  Screen,
  SectionHeader,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useAuth } from '@/lib/auth'
import {
  buildRecapYearSections,
  pickLatestRecap,
  recapMonthOf,
  recapYearOf,
} from '@/lib/recap-archive'
import { formatNumber, formatPeriodLabel } from '@/lib/format'
import {
  usePhaseState,
  useRecaps,
  useJourneyYears,
  type RecapRow,
} from '@/lib/queries'
import type { RecapStackParams } from '@/navigation/RecapNavigator'
import { colors, radius, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<RecapStackParams, 'RecapList'>

type ArchiveRow =
  | { kind: 'yearly'; recap: RecapRow }
  | { kind: 'yearly-pending'; year: string }
  | { kind: 'monthly'; recap: RecapRow }

type ArchiveSection = SectionListData<ArchiveRow, { year: string }>

/**
 * Recap arşivi — web `/recap` liste katmanı (dashboard dili, story değil).
 * En son öne çıkan kartlar + yıl bölümleri + kapak önizlemesi.
 */
export function RecapScreen({ navigation }: Props) {
  const { session } = useAuth()
  const userId = session?.user.id ?? ''
  const phase = usePhaseState()

  /*
   * FAZ 13.6 — Journey önizlemesi.
   *
   * ⚠ Ek sorgu DEĞİL: `useJourneyYears` `frozen` katmanında (30 gün) ve
   *   `JourneyYearsScreen` zaten aynı anahtarı kullanıyor — kullanıcı karta
   *   dokunduğunda veri hazır geliyor, ekran anında açılıyor.
   */
  const journeyYears = useJourneyYears()

  const journeyOzet = useMemo(() => {
    const rows = journeyYears.data ?? []
    if (rows.length === 0) return null
    const yillar = rows.map((r) => r.year).sort((a, b) => a - b)
    return {
      ilk: yillar[0] as number,
      son: yillar[yillar.length - 1] as number,
      yilSayisi: yillar.length,
      toplamCalma: rows.reduce((n, r) => n + (r.play_count ?? 0), 0),
    }
  }, [journeyYears.data])

  /** En yeni yılın ilk 5 kapağı — yolculuğun "yüzü". */
  const journeyKapaklar = useMemo(() => {
    const rows = journeyYears.data ?? []
    if (rows.length === 0) return []
    const enYeni = [...rows].sort((a, b) => b.year - a.year)[0]
    return (enYeni?.covers ?? []).slice(0, 5)
  }, [journeyYears.data])
  const monthly = useRecaps('month')
  const yearly = useRecaps('year')
  const insets = useSafeAreaInsets()

  const loading = phase.isLoading || monthly.isLoading || yearly.isLoading
  const error = phase.isError || monthly.isError || yearly.isError
  const refetching = phase.isRefetching || monthly.isRefetching || yearly.isRefetching

  const monthlyRows = monthly.data ?? []
  const yearlyRows = yearly.data ?? []

  const lastMonthly = useMemo(() => pickLatestRecap(monthlyRows), [monthlyRows])
  const lastYearly = useMemo(() => pickLatestRecap(yearlyRows), [yearlyRows])

  const currentYear = String(new Date().getFullYear())

  const sections = useMemo((): ArchiveSection[] => {
    return buildRecapYearSections(monthlyRows, yearlyRows).map((section) => {
      const data: ArchiveRow[] = []
      if (section.yearly) {
        data.push({ kind: 'yearly', recap: section.yearly })
      } else if (section.year === currentYear) {
        data.push({ kind: 'yearly-pending', year: section.year })
      }
      for (const m of section.months) {
        data.push({ kind: 'monthly', recap: m })
      }
      return { year: section.year, data }
    })
  }, [monthlyRows, yearlyRows, currentYear])

  const openStory = (periodLabel: string) => {
    navigation.navigate('RecapStory', { periodLabel })
  }

  const refetchAll = () => {
    void phase.refetch()
    void monthly.refetch()
    void yearly.refetch()
  }

  const header = (
    <View>
      <FadeIn>
        <Text variant="eyebrow">Your Recaps</Text>
        <Text variant="display" style={styles.title}>Listening recap</Text>
        <Text variant="body" color={colors.textSecondary} style={styles.subtitle}>
          Your completed monthly and yearly listening recaps. Each Recap is a musical snapshot of that period.
        </Text>
      </FadeIn>

      {/* ── Journey hero — İMZA ÜRÜN, EN ÜSTTE ──
          Efendim kararı (2026-08-07): *"Journey her iki yerde de en üstte
          hero section olarak olacak; journey bizim imzamız, onu
          parlatacağız."* Web'de de aynı konumda (recap/page.tsx).
          Journey eskiden Zevkin sekmesindeydi; o sekme kalktı. */}
      <FadeIn delay={40}>
        <PressableCard
          style={styles.journeyHero}
          onPress={() => navigation.navigate('JourneyYears')}
          accessibilityLabel={
            journeyOzet
              ? `Open Journey — from ${journeyOzet.ilk} to ${journeyOzet.son}`
              : "Open Journey"
          }
          accessibilityHint="Your listening story, year by year"
        >
          <Text variant="eyebrow" color={colors.accent}>
            Musical Journey
          </Text>
          <Text variant="title" style={styles.journeyTitle}>
            {/* FAZ 13.6 — kart artık ÖNİZLEME. Eskiden üç satır sabit metindi
                ve içeride ne olduğuna dair hiçbir ipucu vermiyordu; "imza
                ürün" böyle parlamaz. Başlık kullanıcının kendi yıl aralığını
                söylüyor — genel bir slogan değil, ona ait bir sayı. */}
            {journeyOzet ? `${journeyOzet.ilk} — ${journeyOzet.son}` : 'Year by year, you'}
          </Text>
          <Text variant="label" color={colors.textSecondary}>
            {journeyOzet
              ? `${formatNumber(journeyOzet.yilSayisi)} years · ${formatNumber(journeyOzet.toplamCalma)} plays`
              : 'The full story of your listening history'}
          </Text>

          {/* Kapak mozaiği — yolculuğun "yüzü". Kapak yoksa hiç çizilmez;
              boş bir şerit, dolu bir şeritten daha kötü görünürdü. */}
          {journeyKapaklar.length > 0 ? (
            <View style={styles.journeyCovers}>
              {journeyKapaklar.map((c, i) => (
                <CoverArt
                  key={c.track_id ?? `${c.title}-${i}`}
                  url={c.image_url}
                  title={c.title}
                  subtitle={c.artist}
                  size={44}
                />
              ))}
            </View>
          ) : null}

          <View style={styles.journeyAction}>
            <Text variant="label" color={colors.accent}>
              Start Journey
            </Text>
            <Ionicons name="arrow-forward" size={15} color={colors.accent} />
          </View>
        </PressableCard>
      </FadeIn>

      {phase.data?.processing && !phase.data.capabilities.canSeeRecap ? (
        <View style={styles.processingBand}>
          <Text variant="eyebrow" color={colors.accent}>
            Listening history is being processed…
          </Text>
        </View>
      ) : null}

      <View style={styles.latestHeader}>
        <SectionHeader title="En Son" />
      </View>
      <View style={styles.featuredRow}>
        {lastMonthly ? (
          <RecapFeaturedCard
            variant="monthly"
            periodLabel={lastMonthly.period_label}
            onPress={() => openStory(lastMonthly.period_label)}
          />
        ) : (
          <RecapFeaturedCard
            variant="monthly-empty"
            emptyText="It will show here when last month is complete"
          />
        )}
        {lastYearly ? (
          <RecapFeaturedCard
            variant="yearly"
            periodLabel={lastYearly.period_label}
            onPress={() => openStory(lastYearly.period_label)}
          />
        ) : (
          <RecapFeaturedCard
            variant="yearly-pending"
            emptyText={`Your ${currentYear} yearly Recap is being prepared`}
          />
        )}
      </View>

      {sections.length > 0 ? (
        <View style={styles.archiveHeader}>
          <SectionHeader title="Archive" />
        </View>
      ) : null}
    </View>
  )

  if (loading) {
    return (
      <Screen>
        <View style={styles.staticWrap}>
          {header}
          <View style={{ gap: space[3] }}>
            <SkeletonCard lines={2} height={96} />
            <SkeletonCard lines={2} height={96} />
          </View>
        </View>
      </Screen>
    )
  }

  if (error) {
    return (
      <Screen>
        <View style={styles.staticWrap}>{header}</View>
        <EmptyState
          tone="error"
          title="Could not load Recaps"
          body="Check your connection and try again."
          action="Try again"
          onAction={refetchAll}
        />
      </Screen>
    )
  }

  if (phase.data && !phase.data.capabilities.canSeeRecap) {
    return (
      <Screen>
        <PhaseLockedScreen
          title="Recap"
          requiredPhase={3}
          currentPhase={phase.data.phase}
          partialPhase4={phase.data.partialPhase4}
        />
      </Screen>
    )
  }

  return (
    <Screen>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) =>
          item.kind === 'yearly-pending' ? `pending-${item.year}` : `${item.kind}-${item.recap.id}-${index}`
        }
        ListHeaderComponent={header}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: space[16] + insets.bottom },
          sections.length === 0 && styles.listEmptyGrow,
        ]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="albums-outline"
            title="No completed Recaps yet"
            body="Your first Recap will show here when the month is complete."
          />
        }
        renderSectionHeader={({ section }) => (
          <View style={styles.yearHeader}>
            <Text variant="heading" style={styles.yearHeading}>{section.year}</Text>
            <View style={styles.yearRule} />
          </View>
        )}
        renderItem={({ item, index }) => (
          <ArchiveRowItem
            item={item}
            index={index}
            userId={userId}
            onOpen={openStory}
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refetching}
            onRefresh={refetchAll}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
        initialNumToRender={10}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews
      />
    </Screen>
  )
}

const ArchiveRowItem = React.memo(function ArchiveRowItem({
  item,
  index,
  userId,
  onOpen,
}: {
  item: ArchiveRow
  index: number
  userId: string
  onOpen: (label: string) => void
}) {
  if (item.kind === 'yearly-pending') {
    return (
      <FadeIn delay={index < 6 ? index * 30 : 0}>
        <View style={styles.yearlyPending}>
          <Text variant="eyebrow" color={colors.accent}>Yearly Recap</Text>
          <Text variant="body" color={colors.textTertiary}>
            Your {item.year} Recap will be ready when the year is complete
          </Text>
        </View>
      </FadeIn>
    )
  }

  if (item.kind === 'yearly') {
    const recap = item.recap
    return (
      <FadeIn delay={index < 6 ? index * 30 : 0}>
        <PressableCard
          style={styles.yearlyRow}
          onPress={() => onOpen(recap.period_label)}
          accessibilityLabel={`Open ${recapYearOf(recap.period_label)} yearly Recap`}
        >
          <RecapCoverThumb
            userId={userId}
            periodLabel={recap.period_label}
            periodType="year"
            size={64}
          />
          <View style={styles.rowBody}>
            <Text variant="eyebrow" color={colors.accent}>Yearly Recap</Text>
            <Text variant="heading" style={styles.yearlyTitle}>
              {recapYearOf(recap.period_label)}
            </Text>
          </View>
          <Text variant="eyebrow" color={colors.accent}>Open →</Text>
        </PressableCard>
      </FadeIn>
    )
  }

  const recap = item.recap
  const monthLabel = recapMonthOf(recap.period_label)
  return (
    <FadeIn delay={index < 6 ? index * 30 : 0}>
      <PressableCard
        style={styles.monthlyRow}
        onPress={() => onOpen(recap.period_label)}
        accessibilityLabel={`Open ${formatPeriodLabel(recap.period_label)} Recap`}
      >
        <RecapCoverThumb
          userId={userId}
          periodLabel={recap.period_label}
          periodType="month"
          size={52}
        />
        <Text variant="heading" style={styles.monthLabel} numberOfLines={1}>
          {monthLabel}
        </Text>
        <View style={styles.monthTail}>
          <Text variant="eyebrow" color={colors.accent}>Open →</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
        </View>
      </PressableCard>
    </FadeIn>
  )
})

const styles = StyleSheet.create({
  journeyHero: { marginTop: space[6] },
  journeyTitle: { marginTop: space[1], marginBottom: space[1] },
  /** Önizleme kapak mozaiği (13.6) — sarmalayan satır, yatay scroll YOK. */
  journeyCovers: { flexDirection: 'row', gap: space[2], marginTop: space[4] },
  journeyAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginTop: space[4],
    minHeight: 44,
  },
  title: { marginTop: space[1] },
  subtitle: { marginTop: space[2], lineHeight: 22 },
  staticWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  listEmptyGrow: { flexGrow: 1 },
  processingBand: {
    marginTop: space[4],
    paddingVertical: space[3],
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    backgroundColor: colors.accentSubtle,
  },
  latestHeader: { marginTop: space[6] },
  archiveHeader: { marginTop: space[8], marginBottom: space[4] },
  featuredRow: {
    flexDirection: 'row',
    gap: space[3],
    marginBottom: space[6],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    paddingBottom: space[6],
  },
  yearHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    marginTop: space[6],
    marginBottom: space[3],
  },
  yearHeading: {
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: 0.5,
  },
  yearRule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  yearlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    borderTopWidth: 2,
    borderTopColor: colors.accent,
    minHeight: 88,
    marginBottom: space[3],
  },
  yearlyPending: {
    padding: space[5],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    borderTopWidth: 2,
    borderTopColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.bgElevated,
    gap: space[2],
    marginBottom: space[3],
  },
  rowBody: { flex: 1, gap: space[1], minWidth: 0 },
  yearlyTitle: { fontSize: 28, lineHeight: 32 },
  monthlyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 64,
    marginBottom: space[3],
  },
  monthLabel: { flex: 1, minWidth: 0 },
  monthTail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
  },
})
