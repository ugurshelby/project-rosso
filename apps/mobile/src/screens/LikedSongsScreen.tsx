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
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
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
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { fontFamily } from '@/theme/fonts'
import { colors, radius, shadow, space } from '@/theme/tokens'

const SIRALAMALAR: LikedSort[] = ['liked_desc', 'liked_asc', 'plays_desc', 'title_asc']

export function LikedSongsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const [sort, setSort] = useState<LikedSort>('liked_desc')
  const isOffline = useOnlineStatus()
  const q = useLikedSongs(sort)

  const items = (q.data?.pages ?? []).flatMap((p) => p.items)
  const toplam = q.data?.pages[0]?.total ?? 0

  if (q.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load liked songs"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void q.refetch()}
        />
      </Screen>
    )
  }

  const header = (
    <View style={styles.header}>
      {isOffline ? (
        <View style={styles.offlineBanner}>
          <Text variant="label" color={colors.textSecondary}>
            Offline · Showing cached liked songs
          </Text>
        </View>
      ) : null}

      {/* ── 1. Hero Section: 1:1 Liked Songs Artwork ── */}
      <View style={styles.heroSection}>
        <View style={styles.artFrame}>
          <LinearGradient
            colors={['#4A154B', '#7C5CFF']}
            start={{ x: 0, y: 1 }}
            end={{ x: 1, y: 0 }}
            style={StyleSheet.absoluteFill}
          />
          <View pointerEvents="none" style={styles.artTopLight} />
          <Ionicons name="heart" size={62} color="#FFFFFF" style={styles.heartIcon} />
        </View>

        <Text variant="display" style={styles.heroTitle}>
          Liked Songs
        </Text>
        <Text variant="num" color={colors.textSecondary} style={styles.heroSubtitle}>
          {formatNumber(toplam)} songs
        </Text>
      </View>

      {/* ── 2. 4'lü Segmented Control ── */}
      <View style={styles.sortWrap}>
        <SegmentedControl
          label="Sort"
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
        refreshControl={
          <RefreshControl
            refreshing={q.isLoading && items.length > 0}
            onRefresh={() => void q.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
        ListEmptyComponent={
          <EmptyState
            icon="heart-outline"
            title="No liked songs yet"
            body="Songs you liked on Spotify arrive here with your Account Data file."
          />
        }
        renderItem={({ item, index }) => (
          <CatalogRow
            index={index + 1}
            title={item.title}
            subtitle={
              item.likedAt
                ? `${item.artistName} · liked ${formatRelativeTime(item.likedAt)}`
                : item.artistName
            }
            imageUrl={item.imageUrl}
            value={formatNumber(item.playCount)}
            valueHint="plays"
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
  heroSection: {
    alignItems: 'center',
    paddingTop: space[4],
    paddingBottom: space[6],
  },
  artFrame: {
    width: 148,
    height: 148,
    borderRadius: radius.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    ...shadow.card,
  },
  artTopLight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
  },
  heartIcon: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
  },
  heroTitle: {
    fontFamily: fontFamily.display,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
    marginTop: space[4],
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 16,
    letterSpacing: 0.5,
    marginTop: space[1],
  },
  sortWrap: { marginTop: space[2] },
  footer: { paddingVertical: space[6] },
  offlineBanner: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    alignItems: 'center',
    marginBottom: space[3],
  },
})

