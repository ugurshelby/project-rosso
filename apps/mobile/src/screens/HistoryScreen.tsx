import React, { useMemo, useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  EmptyState,
  Screen,
  PressableCard,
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
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { HistoryStackParams } from '@/navigation/HistoryNavigator'
import { goToCreatePlaylist } from '@/navigation/cross-tab'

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

  const navigation = useNavigation<NativeStackNavigationProp<HistoryStackParams>>()

  const {
    data,
    isLoading,
    isError,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useHistoryTop(tab, period, sort)

  // Sayfaları tek listeye düzleştir (FAZ 3.8 — sayfalama).
  const items = useMemo(
    () => (data?.pages ?? []).flat(),
    [data],
  )

  /**
   * Satıra dokunma → detay ekranı (B2'nin panzehiri).
   *
   * ⚠ 2026-08-07 ölçümünde bu ekranda **0 `onPress`** vardı; hiçbir şarkıya,
   *   sanatçıya, albüme dokunulamıyordu. Efendim: *"hangi şarkının veya
   *   artistin, albümün üstüne tıklarsam tıklayayım detay sayfası açılmalı."*
   */
  const openDetail = (item: HistoryItem) => {
    if (tab === 'tracks' && item.trackId) {
      navigation.navigate('TrackDetail', { trackId: item.trackId, title: item.title })
    } else if (tab === 'artists') {
      navigation.navigate('ArtistDetail', { artistName: item.title })
    } else if (tab === 'albums') {
      navigation.navigate('AlbumDetail', { albumName: item.title, artistName: item.subtitle ?? undefined })
    }
  }

  return (
    <Screen>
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
        {/*
          🔴 FAZ 15.8 — Efendim: *"3 büyük toggle → kompakt süzgeç."*

          ⚠ KIRMIZI ÇİZGİ: *"Geçmiş süzgeçleri DOĞRU ÇALIŞIYOR"* — Efendim
            üçünü de iyi buldu. Bu yüzden **hiçbir süzgeç kaldırılmadı,
            davranış değişmedi**. Değişen tek şey YERLEŞİM: dönem ve sıralama
            üst üste iki tam genişlik şeridi yerine YAN YANA tek satır.
            Üç şerit dikeyde ~150px yiyordu; listenin ilk satırı katlamanın
            altında kalıyordu.

          Etiketler de kısaldı ("Süreye göre" → "Süre") çünkü yarım genişlikte
          uzun etiket ölçeklenip küçülürdü; §19.6 ölçekleme son çare, ilk
          çare doğru kelimeyi seçmek.
        */}
        <View style={[styles.controlRow, styles.controlSplit]}>
          <View style={styles.controlHalf}>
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
          <View style={styles.controlHalf}>
            <SegmentedControl
              label="Sıralama"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'time', label: 'Süre' },
                { value: 'count', label: 'Çalma' },
              ]}
            />
          </View>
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
          // Sona yaklaşınca sonraki sayfa — kullanıcı boşluğa bakmaz.
          onEndReached={hasNextPage && !isFetchingNextPage ? () => void fetchNextPage() : undefined}
          onEndReachedThreshold={0.5}
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={styles.footer}>
                <ActivityIndicator color={colors.accent} />
              </View>
            ) : items.length > 0 && !hasNextPage ? (
              /*
               * FAZ 15.8 — *"Playlist oluştur"* CTA'sı.
               *
               * Konum bilinçli: listenin SONU (Peak-End #20 · Serial Position
               * #8). Kullanıcı en çok dinlediklerini baştan sona gezdikten
               * sonra "bunlardan liste yapayım" düşüncesi doğar; başa
               * koymak, henüz görmediği bir şeyden liste yapmasını isterdi.
               *
               * Yalnız liste BİTTİĞİNDE (`!hasNextPage`) çıkar — sayfalama
               * sürerken göstermek, sonu gelmemiş bir listeyi bitmiş
               * göstermek olurdu.
               */
              <View style={styles.ctaWrap}>
                <PressableCard
                  onPress={() => goToCreatePlaylist(navigation)}
                  accessibilityLabel="Bunlardan playlist oluştur"
                >
                  <Text variant="eyebrow">SIRADAKİ ADIM</Text>
                  <Text variant="heading" style={{ marginTop: space[1] }}>
                    Bunlardan liste yap
                  </Text>
                  <Text
                    variant="label"
                    color={colors.textTertiary}
                    style={{ marginTop: space[1] }}
                  >
                    En çok dinlediklerinden Spotify listesi oluştur
                  </Text>
                </PressableCard>
              </View>
            ) : null
          }
          renderItem={({ item, index }) => (
            <Pressable
              style={({ pressed }) => [styles.cell, pressed && styles.cellPressed]}
              onPress={() => openDetail(item)}
              accessibilityRole="button"
              accessibilityLabel={item.subtitle ? `${item.title}, ${item.subtitle}` : item.title}
              accessibilityHint="Detayını aç"
            >
              <View style={styles.coverWrap}>
                <CoverArt
                  url={item.imageUrl}
                  title={item.title}
                  subtitle={item.subtitle}
                  size={COVER_SIZE}
                  radius={tab === 'artists' ? radius.full : radius.md}
                  style={styles.cover}
                />
                {/*
                  FAZ FRONTEND-PREMIUM ek madde (spec §1.4) — atmosfer açıldı
                  (bkz. Screen), ızgara hücreleri de zeminden ince bir kenarlık
                  + üstten hafif ışıkla ayrışsın. Kapak zaten görsel ağırlığı
                  taşıdığı için ağır bir CinematicCard sarmalayıcısı
                  gerekmiyor — yalnız §19.2 "kenarlık = ışığın değdiği yerin
                  ipucu" ilkesinin hafif bir uygulaması.
                */}
                <View
                  pointerEvents="none"
                  style={[
                    styles.coverBorder,
                    tab === 'artists' && styles.coverBorderRound,
                  ]}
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
            </Pressable>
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
  /** Dönem + sıralama yan yana — dikey yoğunluk yarıya iner (15.8). */
  controlSplit: { flexDirection: 'row', gap: space[3] },
  controlHalf: { flex: 1, minWidth: 0 },
  loadingWrap: { paddingHorizontal: space[5] },
  gridContent: { paddingHorizontal: space[5], paddingTop: space[2] },
  gridRow: { gap: space[3] },
  cell: { flex: 1, marginBottom: space[5], minWidth: 0 },
  cellPressed: { opacity: 0.72 },
  footer: { paddingVertical: space[5], alignItems: 'center' },
  /** Liste sonu CTA — ızgara hücrelerinden ayrışsın diye üstten nefes (15.8). */
  ctaWrap: { marginTop: space[4], marginBottom: space[6] },
  coverWrap: { width: '100%', aspectRatio: 1 },
  cover: { width: '100%', height: '100%' },
  /**
   * Kapak üstü ince kenarlık — hairline (§20.4: kenarlık bir SINIR değil,
   * ışığın değdiği yerin ipucu). Kapağın kendi `radius.md`'sine uyar.
   */
  coverBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  coverBorderRound: { borderRadius: radius.full },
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
