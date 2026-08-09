import React, { useMemo } from 'react'
import { FlatList, RefreshControl, ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Button,
  CinematicCard,
  EmptyState,
  FadeIn,
  PreparingState,
  Screen,
  ScreenScroll,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useJourneyYears, type JourneyCoverRow, type JourneyYearRow } from '@/lib/queries'
import { formatNumber, formatPercent, formatMinutesHuman } from '@/lib/format'
import { getGenreColor } from '@/lib/genre-colors'
import type { RecapStackParams } from '@/navigation/RecapNavigator'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Yıl Yıl Yolculuğun — web `/journey`'nin veri özeti (anlatı/story hâli değil).
 *
 * ⚠ Katman notu: `/journey` web'de ANLATI katmanıdır (Bodoni, tam ekran
 * story). Buradaki mobil ekran o anlatının kendisi değil, Zevkin'in altındaki
 * VERİ görünümüdür — bu yüzden Dashboard dilini kullanır, anlatı tipografisini
 * (Bodoni) ödünç almaz (dashboard §11 sızma yasağı).
 *
 * ⚠ FlatList: her yıl kartı 10 kapak GÖRSELİ taşır. `ScrollView` + `.map()` ile
 * 6 yıllık geçmiş = 60 görsel aynı anda bellekte — sanallaştırma şart
 * (mobil §1: Performans önce).
 *
 * Veri: `journey_year_pkg` — hazır paket (`useJourneyYears`).
 */
export function JourneyYearsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RecapStackParams>>()
  const years = useJourneyYears()
  const insets = useSafeAreaInsets()

  // Yeni → eski: en taze yıl önce görünür. `?? []` her render'da yeni dizi
  // üretir; memo'suz `sort` her render'da yeniden koşardı.
  const sorted = useMemo(
    () => [...(years.data ?? [])].sort((a, b) => b.year - a.year),
    [years.data],
  )

  if (years.isError) {
    return (
      <Screen atmosphere={false}>
        <EmptyState
          tone="error"
          title="Yolculuk yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void years.refetch()}
        />
      </Screen>
    )
  }

  if (years.isLoading) {
    return (
      <Screen atmosphere={false}>
        <ScreenScroll>
          <View style={{ gap: space[3] }}>
            <SkeletonCard lines={5} height={220} />
            <SkeletonCard lines={5} height={220} />
          </View>
        </ScreenScroll>
      </Screen>
    )
  }

  if (sorted.length === 0) {
    return (
      <Screen atmosphere={false}>
        <PreparingState what="Yolculuğun" />
      </Screen>
    )
  }

  return (
    <Screen atmosphere={false}>
      <FlatList
        data={sorted}
        keyExtractor={(item) => String(item.year)}
        ListHeaderComponent={
          <View style={styles.immersiveBand}>
            <Text variant="eyebrow" color={colors.accent}>Tam yolculuk</Text>
            <Text variant="body" color={colors.textSecondary} style={styles.immersiveBody}>
              Yılların, kırılman ve bugünün tek uzun sahnede — dinleme hikâyenin tam hâli.
            </Text>
            <Button
              label="Tam yolculuğu aç"
              onPress={() => navigation.navigate('JourneyImmersive')}
              style={styles.immersiveBtn}
            />
          </View>
        }
        contentContainerStyle={[styles.listContent, { paddingBottom: space[16] + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item, index }) => <YearCard year={item} index={index} />}
        refreshControl={
          <RefreshControl
            refreshing={years.isRefetching}
            onRefresh={() => void years.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
        // Her kart görsel taşıdığı için pencere dar tutuldu.
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews
      />
    </Screen>
  )
}

/** `React.memo`: yenileme sırasında değişmeyen yıl kartları yeniden çizilmesin. */
const YearCard = React.memo(function YearCard({
  year: y,
  index,
}: {
  year: JourneyYearRow
  index: number
}) {
  return (
    <FadeIn delay={index < 4 ? index * 40 : 0}>
      <CinematicCard style={styles.card}>
        {/* Yıl başlığı + baskın tür */}
        <View style={styles.head}>
          <Text variant="num" style={styles.year}>
            {y.year}
          </Text>
          {y.genre_label ? (
            <View style={styles.genreTag}>
              <View style={[styles.genreDot, { backgroundColor: getGenreColor(y.genre_label) }]} />
              <Text variant="label" color={colors.textSecondary}>
                {y.genre_label}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Metrikler — 2×2 (3'lü eşit sıra yasağı, §5) */}
        <View style={styles.metrics}>
          <Metric label="Çalma" value={formatNumber(y.play_count)} />
          <Metric label="Süre" value={formatMinutesHuman(y.total_minutes)} />
          <Metric label="Sanatçı" value={formatNumber(y.artist_count)} />
          <Metric label="Keşif" value={formatPercent(y.discovery_rate)} />
        </View>

        {/* O yılın kapakları — yatay şerit (yatay scroll KAB İÇİNDE, §5) */}
        <YearCovers covers={y.covers} year={y.year} />
      </CinematicCard>
    </FadeIn>
  )
})

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Text variant="num" style={styles.metricValue} numberOfLines={1}>
        {value}
      </Text>
      <Text variant="eyebrow" style={{ marginTop: 2 }}>
        {label}
      </Text>
    </View>
  )
}

/**
 * O yılın en çok dinlenen şarkı kapakları.
 * Kapak URL'i yoksa §3.7 fallback (deterministik gradyan) devreye girer.
 *
 * ⚠ Sayfa gövdesi yatay kaymaz (§5 yatay scroll yasağı); kaydırma bu şeridin
 * KENDİ kabında olur — kural bunu açıkça serbest bırakır.
 */
function YearCovers({ covers: input, year }: { covers?: JourneyCoverRow[]; year: number }) {
  const covers = (input ?? []).slice(0, 10)
  if (covers.length === 0) return null

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.coverStrip}
      contentContainerStyle={styles.coverStripContent}
      accessibilityLabel={`${year} yılının öne çıkan kapakları`}
    >
      {covers.map((c, i) => (
        <CoverArt
          key={c.track_id ?? `${c.title}-${i}`}
          url={c.image_url}
          title={c.title}
          subtitle={c.artist}
          size={64}
          radius={radius.sm}
        />
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  immersiveBand: {
    marginBottom: space[6],
    paddingBottom: space[6],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  immersiveBody: { marginTop: space[2], lineHeight: 20 },
  immersiveBtn: { marginTop: space[4], alignSelf: 'flex-start' },
  /*
   * 🔴 FAZ 13.3 — Efendim: yıl seçici *"sayfaya yapıştırılmış şerit"* gibi
   *    duruyordu. Kök neden: düz `Card` + 12px aralık — kartlar zeminden
   *    ayrışmıyor, uç uca eklenmiş bir şerit okunuyordu.
   *
   * `CinematicCard` (§19.2 ışık+gölge) + nefes payı: her yıl artık
   * kendi başına duran bir "sahne", şeridin bir dilimi değil.
   */
  card: { marginBottom: space[5] },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space[3] },
  /** Yıl bir kimlik anıdır — büyük sayı (§3.5). Accent ALMAZ (§3.1). */
  year: { fontSize: 34, lineHeight: 40 },
  genreTag: { flexDirection: 'row', alignItems: 'center', gap: space[2] },
  genreDot: { width: 8, height: 8, borderRadius: 4 },

  metrics: { flexDirection: 'row', flexWrap: 'wrap', marginTop: space[4] },
  metric: { width: '50%', paddingVertical: space[2], paddingRight: space[3] },
  metricValue: { fontSize: 18 },

  coverStrip: { marginTop: space[4], marginHorizontal: -space[4] },
  coverStripContent: { paddingHorizontal: space[4], gap: space[2] },
})
