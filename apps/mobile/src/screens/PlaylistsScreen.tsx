import React, { useMemo, useState } from 'react'
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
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
import { sonHareketZamani } from '@/lib/playlist-sort'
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
  /*
   * FAZ 11.4 — varsayılan `'name'` değil **`'recent'`**.
   *
   * Efendim'in 142 listesi var; alfabetik açılış, en son dokunduğu listeyi
   * ekranın çok altına atıyordu. "Kütüphanem" ekranında beklenen ilk satır
   * "az önce çalıştığım/güncellediğim" listedir.
   */
  const [sort, setSort] = useState<SortKey>('recent')

  /**
   * `data ?? []` her render'da YENİ bir dizi üretir; doğrudan `useMemo`
   * bağımlılığına verilirse memo hiç tutmaz (141 listeyi her render'da yeniden
   * sıralarız). Bu yüzden önce data'nın kendisini memolayıp öyle kullanıyoruz.
   */
  const list = useMemo(() => playlists.data ?? [], [playlists.data])

  const sorted = useMemo(() => {
    const copy = [...list]

    if (sort === 'size') {
      /*
       * ⚠ Eşit boyutlu listelerde `sort` kararsız kalıp rastgele sıra
       *   üretiyordu (39 farklı boyut, 142 liste → çok sayıda beraberlik).
       *   Kullanıcı aynı ekranı iki kez açıp farklı sıra görüyordu. Ada göre
       *   ikincil sıralama bunu deterministik yapar.
       */
      return copy.sort(
        (a, b) => b.trackCount - a.trackCount || a.name.localeCompare(b.name, 'tr'),
      )
    }

    if (sort === 'recent') {
      /*
       * 🔴 FAZ 11.5 (ölçüldü 2026-08-09): 142 listenin **28'inde `synced_at`
       *    NULL**. Eski kod bunlara `0` verip listenin en dibine atıyordu —
       *    "Yeni" sıralaması sessizce yanlış cevap veriyordu.
       *
       *    `updated_at` yedek ölçü: liste Spotify'la eşitlenmemiş olabilir
       *    ama bizde bir kaydı değişmiştir. İkisinin EN YENİSİ alınır.
       */
      return copy.sort(
        (a, b) =>
          sonHareketZamani(b) - sonHareketZamani(a) || a.name.localeCompare(b.name, 'tr'),
      )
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

      {/* ── ÜÇ KART: Create · Mood · Liked (Efendim kararı, 2026-08-07) ──
          Web'le birebir. Üçünün YAPISI aynı; `Mood` yalnız RENK ve efektte
          ayrışır (§4.1 Von Restorff: aynı yapı + farklı renk = göz oraya
          gider). Başlıklar tek kelime İngilizce — Efendim'in açık isteği. */}
      <View style={styles.heroCards}>
        <HeroCard
          icon="add"
          title="Create"
          desc="Oluştur · otomasyon"
          onPress={() => navigation.navigate('CreatePlaylist')}
        />
        <HeroCard
          icon="sparkles"
          title="Mood"
          desc="Gününün senleri"
          mood
          onPress={() => navigation.navigate('Mood')}
        />
        <HeroCard
          icon="heart"
          title="Liked"
          desc="Beğendiklerin"
          onPress={() => navigation.navigate('LikedSongs')}
        />
      </View>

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

/**
 * Hero kartı — Create · Mood · Liked.
 *
 * ⚠ `mood` bayrağı YALNIZ renk/efekt değiştirir; yapı, boyut ve tipografi
 *   aynı kalır. Yapıyı da değiştirmek hiyerarşiyi bozardı (§4.1).
 */
function HeroCard({
  icon,
  title,
  desc,
  mood = false,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  desc: string
  mood?: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title} — ${desc}`}
      style={({ pressed }) => [
        styles.heroCard,
        mood && styles.heroCardMood,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.heroIcon, mood && styles.heroIconMood]}>
        <Ionicons name={icon} size={18} color={mood ? '#FCD34D' : colors.accent} />
      </View>
      <Text variant="heading" style={styles.heroTitle}>
        {title}
      </Text>
      <Text variant="eyebrow" numberOfLines={2}>
        {desc}
      </Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  heroCards: { flexDirection: 'row', gap: space[2], marginTop: space[5] },
  heroCard: {
    flex: 1,
    minHeight: 96,
    padding: space[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    gap: 2,
  },
  /** TEK bilinçli renk sapması — sarı-turuncu-mor (§4.1). */
  heroCardMood: {
    backgroundColor: '#2A1F2E',
    borderColor: '#5C3A2E',
  },
  heroIcon: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[1],
  },
  heroIconMood: { backgroundColor: 'rgba(0,0,0,0.32)' },
  heroTitle: { letterSpacing: 0.3 },
  pressed: { opacity: 0.72 },
  title: { marginTop: space[1], marginBottom: space[2] },
  loadingWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[4] },
  tile: { flex: 1 },
  sortWrap: { marginTop: space[5], marginBottom: space[6] },
  itemWrap: {},
})
