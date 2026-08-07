/**
 * Sayfalanabilir liste kabuğu — `FlatList` + sonsuz kaydırma.
 *
 * 🔴 NEDEN VAR (2026-08-07 mühendislik denetimi):
 *    **M1** — sayfalama HİÇ yoktu: `useInfiniteQuery` 0 kullanım, `.range()`
 *             0 kullanım, `p_limit: 100` sabit. 8.341 şarkılı kullanıcıda
 *             ilk açılış yavaşlıyor, bellek şişiyordu.
 *    **M2** — `ScrollView` + `.map()` 6 dosyada kullanılıyordu; bu
 *             `mobil-design.md` §13'ün doğrudan ihlali (sınırsız liste
 *             sanallaştırılmalı).
 *
 * Bu kabuk ikisini birden kapatır: `FlatList` sanallaştırır, `onEndReached`
 * bir sonraki sayfayı ister.
 *
 * §8: beş durum — yükleniyor · boş · hata · hazırlanıyor · çevrimdışı.
 *     Kabuk bunlardan üçünü (yükleniyor/boş/hata) doğrudan yönetir.
 */

import React from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItem,
  type ViewStyle,
} from 'react-native'
import { colors, space } from '@/theme/tokens'
import { EmptyState } from './states'
import { SkeletonList } from './states'

export function PagedList<T>({
  data,
  renderItem,
  keyExtractor,
  // Durumlar
  isLoading,
  isError,
  emptyTitle,
  emptyBody,
  onRetry,
  // Sayfalama
  onEndReached,
  hasNextPage,
  isFetchingNextPage,
  // Tazeleme
  onRefresh,
  isRefreshing,
  // Düzen
  ListHeaderComponent,
  ItemSeparatorComponent,
  contentContainerStyle,
  /**
   * Sabit satır yüksekliği biliniyorsa ver — `getItemLayout` kurulur,
   * kaydırma ölçümü atlanır (uzun listede gözle görülür fark).
   */
  itemHeight,
}: {
  data: T[]
  renderItem: ListRenderItem<T>
  keyExtractor: (item: T, index: number) => string
  isLoading?: boolean
  isError?: boolean
  emptyTitle?: string
  emptyBody?: string
  onRetry?: () => void
  onEndReached?: () => void
  hasNextPage?: boolean
  isFetchingNextPage?: boolean
  onRefresh?: () => void
  isRefreshing?: boolean
  ListHeaderComponent?: React.ComponentType | React.ReactElement | null
  ItemSeparatorComponent?: React.ComponentType | null
  contentContainerStyle?: ViewStyle
  itemHeight?: number
}) {
  if (isLoading) return <SkeletonList rows={6} />

  if (isError) {
    return (
      <EmptyState
        tone="error"
        title="Yüklenemedi"
        body="Bağlantını kontrol edip tekrar dene."
        action={onRetry ? 'Tekrar dene' : undefined}
        onAction={onRetry}
      />
    )
  }

  if (data.length === 0) {
    return (
      <EmptyState
        title={emptyTitle ?? 'Burada henüz bir şey yok'}
        body={emptyBody}
      />
    )
  }

  return (
    <FlatList
      data={data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      ListHeaderComponent={ListHeaderComponent}
      ItemSeparatorComponent={ItemSeparatorComponent}
      contentContainerStyle={contentContainerStyle}
      showsVerticalScrollIndicator={false}
      // Sayfalama: eşik 0.5 → ekranın yarısı kaldığında ister, kullanıcı
      // boşluğa bakmadan sonraki sayfa gelir.
      onEndReached={hasNextPage && !isFetchingNextPage ? onEndReached : undefined}
      onEndReachedThreshold={0.5}
      ListFooterComponent={
        isFetchingNextPage ? (
          <View style={styles.footer}>
            <ActivityIndicator color={colors.accent} />
          </View>
        ) : null
      }
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={Boolean(isRefreshing)}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        ) : undefined
      }
      // Sanallaştırma ayarları — §13. windowSize 7 ≈ ekranın 3 katı önde/arkada.
      initialNumToRender={12}
      maxToRenderPerBatch={12}
      windowSize={7}
      removeClippedSubviews
      getItemLayout={
        itemHeight
          ? (_, index) => ({ length: itemHeight, offset: itemHeight * index, index })
          : undefined
      }
    />
  )
}

const styles = StyleSheet.create({
  footer: { paddingVertical: space[5], alignItems: 'center' },
})
