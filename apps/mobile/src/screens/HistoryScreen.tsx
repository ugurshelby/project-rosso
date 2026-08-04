import React, { useState } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  EmptyState,
  Screen,
  SegmentedControl,
  SkeletonList,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import {
  useHistoryTop,
  type HistoryItem,
  type HistoryTab,
  type HistoryPeriod,
  type HistorySort,
} from '@/lib/queries'
import { formatNumber, formatMinutesHuman } from '@/lib/format'
import { colors, radius, space } from '@/theme/tokens'

/**
 * Dinleme Geçmişi — web `/gecmis` karşılığı.
 * 3 sekme (Şarkı/Sanatçı/Albüm) × dönem × sıralama.
 *
 * Düzen: 2 sütun ızgara — mobilde kapak odaklı okunurluk. 1:1 kapak oranı
 * korunur (recap kart prensipleri: "1:1 kutsal").
 *
 * ⚠ Sıra numarası kapak üzerinde scrim'li rozet olarak durur — dashboard §7:
 * "Görsel üstündeki metin her zaman scrim/gradient ister."
 */
function statLabel(item: HistoryItem, sort: HistorySort): string {
  return sort === 'count'
    ? `${formatNumber(item.playCount)} çalma`
    : formatMinutesHuman(Math.round(item.totalMs / 60000))
}

export function HistoryScreen() {
  const [tab, setTab] = useState<HistoryTab>('tracks')
  const [period, setPeriod] = useState<HistoryPeriod>('month')
  const [sort, setSort] = useState<HistorySort>('time')
  const insets = useSafeAreaInsets()

  const { data, isLoading, isError, refetch } = useHistoryTop(tab, period, sort)
  const items = data ?? []

  return (
    <Screen atmosphere={false}>
      <View style={styles.controls}>
        <SegmentedControl
          label="İçerik türü"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'tracks', label: 'Şarkı' },
            { value: 'artists', label: 'Sanatçı' },
            { value: 'albums', label: 'Albüm' },
          ]}
        />
        <View style={styles.controlRow}>
          <SegmentedControl
            label="Dönem"
            value={period}
            onChange={setPeriod}
            options={[
              { value: 'month', label: 'Ay' },
              { value: 'year', label: 'Yıl' },
              { value: 'alltime', label: 'Tümü' },
            ]}
          />
        </View>
        <View style={styles.controlRow}>
          <SegmentedControl
            label="Sıralama"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'time', label: 'Süreye göre' },
              { value: 'count', label: 'Çalmaya göre' },
            ]}
          />
        </View>
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <SkeletonList rows={8} />
        </View>
      ) : isError ? (
        <EmptyState
          tone="error"
          title="Geçmiş yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void refetch()}
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon="time-outline"
          title="Bu aralıkta kayıt yok"
          body="Farklı bir dönem seçmeyi dene."
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(it) => it.key}
          numColumns={2}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={[styles.gridContent, { paddingBottom: space[12] + insets.bottom }]}
          showsVerticalScrollIndicator={false}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={7}
          removeClippedSubviews
          renderItem={({ item, index }) => (
            <View style={styles.cell}>
              <View style={styles.coverWrap}>
                <CoverArt
                  url={item.imageUrl}
                  title={item.title}
                  subtitle={item.subtitle}
                  size={COVER_SIZE}
                  radius={tab === 'artists' ? radius.full : radius.md}
                  style={styles.cover}
                />
                {/* Sıra rozeti: scrim'li, accent DEĞİL (§3.1) */}
                <View style={styles.rank}>
                  <Text variant="eyebrow" color={colors.textPrimary}>
                    {index + 1}
                  </Text>
                </View>
              </View>
              <Text variant="body" numberOfLines={1} style={{ marginTop: space[2] }}>
                {item.title}
              </Text>
              {item.subtitle ? (
                <Text variant="label" color={colors.textSecondary} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              ) : null}
              <Text variant="eyebrow" style={{ marginTop: 2 }}>
                {statLabel(item, sort)}
              </Text>
            </View>
          )}
        />
      )}
    </Screen>
  )
}

/**
 * Kapak, hücre genişliğini doldurur. `CoverArt` sabit `size` ister; ızgara
 * hücresi esnek olduğu için stil ile %100'e çekiyoruz — `size` yalnız fallback
 * baş harfinin ölçeğini belirliyor.
 */
const COVER_SIZE = 160

const styles = StyleSheet.create({
  controls: { paddingHorizontal: space[5], paddingTop: space[4], paddingBottom: space[4] },
  controlRow: { marginTop: space[3] },
  loadingWrap: { paddingHorizontal: space[5] },
  gridContent: { paddingHorizontal: space[5], paddingTop: space[2] },
  gridRow: { gap: space[3] },
  cell: { flex: 1, marginBottom: space[5], minWidth: 0 },
  coverWrap: { width: '100%', aspectRatio: 1 },
  cover: { width: '100%', height: '100%' },
  rank: {
    position: 'absolute',
    top: space[2],
    left: space[2],
    minWidth: 24,
    height: 24,
    paddingHorizontal: space[1],
    borderRadius: radius.full,
    // Görsel üstü metin scrim ister (§7) — token'daki scrim rengi.
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
