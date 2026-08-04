import React, { useMemo } from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Card,
  Divider,
  EmptyState,
  ListRow,
  Screen,
  SkeletonList,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { usePlaylists, usePlaylistTracks } from '@/lib/library'
import { formatDuration, formatMinutesHuman, formatNumber, formatRelativeTime } from '@/lib/format'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<LibraryStackParams, 'PlaylistDetail'>

/**
 * Çalma listesi detayı — web `/playlists/[id]` karşılığı.
 *
 * Spotify liste hiyerarşisi (design.md §1): sıra + kapak + ad + süre.
 * Yoğunluk modu Index — uzun liste, sıkı satır.
 */
export function PlaylistDetailScreen({ route }: Props) {
  const { playlistId } = route.params
  const tracks = usePlaylistTracks(playlistId)
  const playlists = usePlaylists()
  const insets = useSafeAreaInsets()

  const playlist = (playlists.data ?? []).find((p) => p.id === playlistId) ?? null
  // `?? []` her render'da yeni dizi üretir → memo tutmaz. Önce data'yı memola.
  const rows = useMemo(() => tracks.data ?? [], [tracks.data])

  /** Toplam süre — yalnız süresi bilinen şarkılardan (bilinmeyeni 0 sayarız). */
  const totalMinutes = useMemo(
    () => Math.round(rows.reduce((sum, t) => sum + (t.durationMs ?? 0), 0) / 60000),
    [rows],
  )

  if (tracks.isError) {
    return (
      <Screen atmosphere={false}>
        <EmptyState
          tone="error"
          title="Liste yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void tracks.refetch()}
        />
      </Screen>
    )
  }

  const header = (
    <View style={styles.header}>
      <Card style={styles.heroCard}>
        <View style={styles.heroRow}>
          <CoverArt
            url={playlist?.coverUrl}
            title={playlist?.name ?? route.params.name}
            subtitle={playlist?.platform}
            size={88}
            radius={radius.md}
          />
          <View style={styles.heroBody}>
            <Text variant="heading" numberOfLines={3}>
              {playlist?.name ?? route.params.name}
            </Text>
            <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[2] }}>
              {formatNumber(playlist?.trackCount ?? rows.length)} şarkı
              {totalMinutes > 0 ? ` · ${formatMinutesHuman(totalMinutes)}` : ''}
            </Text>
            {playlist?.syncedAt ? (
              <Text variant="eyebrow" style={{ marginTop: space[2] }}>
                {formatRelativeTime(playlist.syncedAt)} eşitlendi
              </Text>
            ) : null}
          </View>
        </View>

        {playlist?.description ? (
          <Text variant="body" color={colors.textSecondary} style={styles.description}>
            {playlist.description}
          </Text>
        ) : null}
      </Card>
    </View>
  )

  if (tracks.isLoading) {
    return (
      <Screen atmosphere={false}>
        <View style={styles.loadingWrap}>
          {header}
          <SkeletonList rows={10} />
        </View>
      </Screen>
    )
  }

  return (
    <Screen atmosphere={false}>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.key}
        ListHeaderComponent={header}
        contentContainerStyle={[styles.listContent, { paddingBottom: space[16] + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="musical-notes-outline"
            title="Bu listede şarkı görünmüyor"
            body="Liste eşitlendiğinde şarkılar burada belirir."
          />
        }
        renderItem={({ item, index }) => (
          <>
            {index > 0 ? <Divider /> : null}
            <ListRow
              index={index + 1}
              leading={
                <CoverArt
                  url={item.imageUrl}
                  title={item.title}
                  subtitle={item.artist}
                  size={44}
                />
              }
              title={item.title}
              subtitle={item.artist}
              value={item.durationMs ? formatDuration(item.durationMs) : undefined}
            />
          </>
        )}
        initialNumToRender={14}
        maxToRenderPerBatch={14}
        windowSize={9}
        removeClippedSubviews
      />
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { marginBottom: space[5] },
  loadingWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  heroCard: {},
  heroRow: { flexDirection: 'row', gap: space[4] },
  heroBody: { flex: 1, minWidth: 0 },
  description: { marginTop: space[4] },
})
