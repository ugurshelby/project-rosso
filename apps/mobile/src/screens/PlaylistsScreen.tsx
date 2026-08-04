import React, { useMemo, useState } from 'react'
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  Divider,
  EmptyState,
  ListRow,
  Screen,
  SectionHeader,
  SegmentedControl,
  SkeletonList,
  StatTile,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { usePlaylists, type PlaylistRow } from '@/lib/library'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, space } from '@/theme/tokens'

type SortKey = 'name' | 'size' | 'recent'

/**
 * Çalma Listeleri — web `/playlists` karşılığı.
 *
 * Yoğunluk modu: **Index** (dashboard §5) — sıkı satır, çok öğe. 141 liste
 * ölçüldü canlıda; bu ekran uzun listeye göre tasarlanır.
 *
 * ⚠ `FlatList` kullanılıyor, `ScrollView.map` değil: 141 satır (ve büyüyecek)
 * için sanallaştırma şart — mobil §1 "Performans > … > Tasarım".
 */
export function PlaylistsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const playlists = usePlaylists()
  const insets = useSafeAreaInsets()
  const [sort, setSort] = useState<SortKey>('name')

  /**
   * `data ?? []` her render'da YENİ bir dizi üretir; doğrudan `useMemo`
   * bağımlılığına verilirse memo hiç tutmaz (141 listeyi her render'da yeniden
   * sıralarız). Bu yüzden önce data'nın kendisini memolayıp öyle kullanıyoruz.
   */
  const list = useMemo(() => playlists.data ?? [], [playlists.data])

  const sorted = useMemo(() => {
    const copy = [...list]
    if (sort === 'size') return copy.sort((a, b) => b.trackCount - a.trackCount)
    if (sort === 'recent') {
      return copy.sort((a, b) => {
        const ta = a.syncedAt ? new Date(a.syncedAt).getTime() : 0
        const tb = b.syncedAt ? new Date(b.syncedAt).getTime() : 0
        return tb - ta
      })
    }
    return copy.sort((a, b) => a.name.localeCompare(b.name, 'tr'))
  }, [list, sort])

  const totalTracks = useMemo(
    () => list.reduce((sum, p) => sum + p.trackCount, 0),
    [list],
  )

  if (playlists.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Listeler yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void playlists.refetch()}
        />
      </Screen>
    )
  }

  const header = (
    <View>
      <Text variant="eyebrow">Kütüphanen</Text>
      <Text variant="display" style={styles.title}>
        Çalma Listeleri
      </Text>

      {playlists.isLoading ? null : list.length > 0 ? (
        <>
          <View style={styles.tileRow}>
            <StatTile value={formatNumber(list.length)} label="Liste" style={styles.tile} />
            <StatTile value={formatNumber(totalTracks)} label="Şarkı" style={styles.tile} />
          </View>

          <View style={styles.sortWrap}>
            <SegmentedControl
              label="Sıralama"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'name', label: 'Ada göre' },
                { value: 'size', label: 'Boyuta göre' },
                { value: 'recent', label: 'Yeni' },
              ]}
            />
          </View>

          <SectionHeader title={`${formatNumber(sorted.length)} liste`} />
        </>
      ) : null}
    </View>
  )

  return (
    <Screen>
      {playlists.isLoading ? (
        <View style={styles.loadingWrap}>
          {header}
          <SkeletonList rows={8} />
        </View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={header}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: space[16] + insets.bottom },
          ]}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <EmptyState
              icon="list-outline"
              title="Henüz çalma listen yok"
              body="Spotify hesabın bağlandığında listelerin burada görünür."
            />
          }
          renderItem={({ item, index }) => (
            <PlaylistItem
              playlist={item}
              showDivider={index > 0}
              onPress={() =>
                navigation.navigate('PlaylistDetail', {
                  playlistId: item.id,
                  name: item.name,
                })
              }
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={playlists.isRefetching}
              onRefresh={() => void playlists.refetch()}
              tintColor={colors.accent}
              colors={[colors.accent]}
              progressBackgroundColor={colors.surface}
            />
          }
          // Uzun listede kaydırma akıcılığı (mobil §1: performans önce).
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={9}
          removeClippedSubviews
        />
      )}
    </Screen>
  )
}

function PlaylistItem({
  playlist,
  onPress,
  showDivider,
}: {
  playlist: PlaylistRow
  onPress: () => void
  showDivider: boolean
}) {
  const synced = formatRelativeTime(playlist.syncedAt)
  const subtitle = [
    `${formatNumber(playlist.trackCount)} şarkı`,
    synced ? `${synced} eşitlendi` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <View style={styles.itemWrap}>
      {showDivider ? <Divider /> : null}
      <ListRow
        leading={
          <CoverArt
            url={playlist.coverUrl}
            title={playlist.name}
            subtitle={playlist.platform}
            size={52}
            radius={radius.sm}
          />
        }
        title={playlist.name}
        subtitle={subtitle}
        onPress={onPress}
        chevron
      />
    </View>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1], marginBottom: space[2] },
  loadingWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[4] },
  tile: { flex: 1 },
  sortWrap: { marginTop: space[5], marginBottom: space[6] },
  itemWrap: {},
})
