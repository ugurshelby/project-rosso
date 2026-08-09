/**
 * Beğenilen şarkılar — web `/playlists/liked` karşılığı. **FAZ 12.2**
 *
 * 🔴 ÖNCEKİ HÂL: 20 satır, `PreparingState`. Ölçüm (2026-08-09): kullanıcının
 *    **2.686 beğenisi** var ve `liked_songs_page` RPC'si çalışıyor.
 *
 * ⚠ Sayfalama ZORUNLU (M1): 2.686 satırı tek seferde çekmek telefonun belleğini
 *   şişirir; ayrıca Supabase REST ~1000 satırda sessizce kırpıyor (hafızadaki
 *   bug). `useInfiniteQuery` + `FlatList onEndReached`.
 */

import React, { useState } from 'react'
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  EmptyState,
  Screen,
  SegmentedControl,
  SkeletonList,
  Text,
} from '@/components/ui'
import { CatalogRow } from '@/components/catalog'
import { useLikedSongs, LIKED_SORT_LABEL, type LikedSort } from '@/lib/liked-songs'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, space } from '@/theme/tokens'

const SIRALAMALAR: LikedSort[] = ['liked_desc', 'liked_asc', 'plays_desc', 'title_asc']

export function LikedSongsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const [sort, setSort] = useState<LikedSort>('liked_desc')
  const q = useLikedSongs(sort)

  const items = (q.data?.pages ?? []).flatMap((p) => p.items)
  const toplam = q.data?.pages[0]?.total ?? 0

  if (q.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Beğeniler yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void q.refetch()}
        />
      </Screen>
    )
  }

  const header = (
    <View style={styles.header}>
      <Text variant="eyebrow">KÜTÜPHANEN</Text>
      <Text variant="title" style={{ marginTop: space[1] }}>
        Beğenilen Şarkılar
      </Text>
      {/* Toplam DB'den gelir (`total_count`), listenin uzunluğundan değil —
          sayfalamada ikisi farklıdır ve `items.length` yalan söylerdi. */}
      <Text variant="eyebrow" style={{ marginTop: space[2] }}>
        {formatNumber(toplam)} şarkı
      </Text>
      <View style={styles.sortWrap}>
        <SegmentedControl
          label="Sıralama"
          value={sort}
          onChange={setSort}
          options={SIRALAMALAR.map((s) => ({ value: s, label: LIKED_SORT_LABEL[s] }))}
        />
      </View>
    </View>
  )

  if (q.isLoading) {
    return (
      <Screen>
        <View style={styles.content}>
          {header}
          <SkeletonList rows={8} />
        </View>
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={items}
        keyExtractor={(t) => t.trackId}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            icon="heart-outline"
            title="Henüz beğeni yok"
            body="Spotify'da beğendiğin şarkılar Account Data dosyanla birlikte buraya gelir."
          />
        }
        renderItem={({ item, index }) => (
          <CatalogRow
            index={index + 1}
            title={item.title}
            subtitle={
              item.likedAt
                ? `${item.artistName} · ${formatRelativeTime(item.likedAt)} beğenildi`
                : item.artistName
            }
            imageUrl={item.imageUrl}
            value={formatNumber(item.playCount)}
            valueHint="çalma"
            onPress={() =>
              navigation.navigate('TrackDetail', { trackId: item.trackId, title: item.title })
            }
          />
        )}
        onEndReached={() => {
          // ⚠ `hasNextPage` kontrolü şart: sınırda `onEndReached` birkaç kez
          //   tetiklenir ve koruma olmadan aynı sayfa üst üste istenir.
          if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage()
        }}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          q.isFetchingNextPage ? (
            /* Sayfalama spinner'ı MEŞRU (kabul kriteri): iskelet burada
               yanlış olurdu — liste zaten dolu, yalnız devamı geliyor. */
            <View style={styles.footer}>
              <ActivityIndicator color={colors.accent} />
            </View>
          ) : null
        }
        initialNumToRender={12}
        maxToRenderPerBatch={12}
        windowSize={9}
        removeClippedSubviews
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space[5], paddingBottom: space[16] },
  header: { paddingTop: space[4], paddingBottom: space[4] },
  sortWrap: { marginTop: space[4] },
  footer: { paddingVertical: space[6] },
})
