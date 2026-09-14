import React, { useCallback, useMemo, useState } from 'react'
import {
  Animated,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  View,
} from 'react-native'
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
  usePressPhysics,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { usePlaylists, type PlaylistRow } from '@/lib/library'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import { sonHareketZamani } from '@/lib/playlist-sort'
import {
  filterByName,
  groupByYear,
  hasFoldablePlaylists,
} from '@/lib/playlist-folders'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import { colors, moodHero, radius, shadow, space } from '@/theme/tokens'
import { haptics } from '@/theme/physics'


type SortKey = 'name' | 'size' | 'recent'

/**
 * Düzleştirilmiş liste satırı — klasör başlığı ya da playlist (FAZ 15.4).
 * Tek `FlatList`te karışık tip taşımak, iç içe liste kurmadan sanallaştırmayı
 * korumanın yolu (§13 · M2).
 */
type Satir =
  | { tip: 'klasor'; yil: string; adet: number; kapali: boolean }
  | { tip: 'liste'; playlist: PlaylistRow }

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
  const isOffline = useOnlineStatus()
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

  /*
   * FAZ 15.4 — arama · klasör görünümü.
   *
   * Web `PlaylistLibrary` dört boyut sunuyor: **arama · sıralama · grid/list ·
   * yıl klasörleri**. Mobilde sıralama zaten vardı; kalan üçü eklendi.
   *
   * ⚠ grid/list AYRIMI MOBİLE TAŞINMADI — bilinçli. Web'de ızgara geniş
   *   ekranda 4 sütun sığdırıyor; 360px'te iki sütunluk kapak ızgarası
   *   liste satırından daha az bilgi gösterir (ad kırpılır, şarkı sayısı
   *   kaybolur). Tek görünüm bırakmak, kullanıcıya işe yaramayan bir
   *   seçenek sunmaktan iyidir (Hick #1).
   */
  const [query, setQuery] = useState('')
  const [folderMode, setFolderMode] = useState(true)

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
        (a, b) => b.trackCount - a.trackCount || a.name.localeCompare(b.name, 'en'),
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
          sonHareketZamani(b) - sonHareketZamani(a) || a.name.localeCompare(b.name, 'en'),
      )
    }

    return copy.sort((a, b) => a.name.localeCompare(b.name, 'en'))
  }, [list, sort])

  const totalTracks = useMemo(
    () => list.reduce((sum, p) => sum + p.trackCount, 0),
    [list],
  )

  /** Aramadan geçmiş + sıralı liste — gösterilen her şeyin kaynağı. */
  const gorunen = useMemo(() => filterByName(sorted, query), [sorted, query])

  /** Klasörlenebilir liste var mı? Yoksa klasör düğmesi hiç çizilmez. */
  const klasorlenebilir = useMemo(() => hasFoldablePlaylists(list), [list])

  /*
   * Klasörlü görünüm yalnız üç koşul birlikteyken (web ile aynı kural):
   *   ① kullanıcı klasör modunu açık bıraktı
   *   ② gerçekten klasörlenebilir liste var
   *   ③ ARAMA YAPILMIYOR
   *
   * ⚠ ③ kritik: arama sonucunu klasörlere bölmek, kullanıcının aradığı tek
   *   listeyi kapalı bir klasörün içine saklayabilirdi.
   */
  const klasorluGorunum = folderMode && klasorlenebilir && !query.trim()
  const gruplar = useMemo(
    () => (klasorluGorunum ? groupByYear(gorunen) : null),
    [klasorluGorunum, gorunen],
  )

  /**
   * Kapalı yıllar. Web'de varsayılan **AÇIK** (Efendim 2026-07-26:
   * *"açılır-kapanır başlık"* + hepsi açık başlar); kapatılanlar burada
   * tutulur. Set'te yoksa açık ⇒ yeni bir yıl geldiğinde kendiliğinden açık
   * gelir, kullanıcı onu "kayıp" sanmaz.
   *
   * ⚠ Plan 7.1 notu *"klasörler KAPALI başlar"* diyordu; web'i kaynak aldım
   *   (§0 "web nasılsa app de öyle"). Kapalı başlamak, 142 listesi olan
   *   kullanıcıya açılışta boş bir ekran gösterirdi.
   */
  const [kapaliYillar, setKapaliYillar] = useState<Set<string>>(new Set())

  const yilAcKapa = useCallback((yil: string) => {
    setKapaliYillar((onceki) => {
      const yeni = new Set(onceki)
      if (yeni.has(yil)) yeni.delete(yil)
      else yeni.add(yil)
      return yeni
    })
  }, [])

  /**
   * Klasörlü görünümü TEK BİR DÜZ diziye indirger.
   *
   * ⚠ Neden düzleştirme: iç içe `FlatList` ya da `ScrollView`+`.map()`
   *   sanallaştırmayı öldürürdü (§13 · M2). Tek liste, karışık satır tipi —
   *   142 liste + 10 klasör başlığı hâlâ sanallaştırılmış kalıyor.
   *
   * Sıra (web ile aynı): önce KLASÖRSÜZ listeler (kullanıcının kendi kurduğu
   * "Nowadays", "Summer Hits"), sonra yıl klasörleri. Otomatik arşiv,
   * günlük kullanımın üstüne çıkmaz.
   */
  const satirlar = useMemo((): Satir[] => {
    if (!gruplar) return gorunen.map((p) => ({ tip: 'liste' as const, playlist: p }))

    const out: Satir[] = gruplar.unfoldered.map((p) => ({ tip: 'liste' as const, playlist: p }))
    for (const f of gruplar.folders) {
      const kapali = kapaliYillar.has(f.year)
      out.push({ tip: 'klasor', yil: f.year, adet: f.playlists.length, kapali })
      if (!kapali) {
        for (const p of f.playlists) out.push({ tip: 'liste', playlist: p })
      }
    }
    return out
  }, [gruplar, gorunen, kapaliYillar])

  if (playlists.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load playlists"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void playlists.refetch()}
        />
      </Screen>
    )
  }

  const header = (
    <View>
      {isOffline ? (
        <View style={styles.offlineBanner}>
          <Text variant="label" color={colors.textSecondary}>
            Offline mode · Showing cached playlists
          </Text>
        </View>
      ) : null}
      <Text variant="eyebrow">Your library</Text>
      <Text variant="display" style={styles.title}>
        Playlists
      </Text>

      {/* ── ÜÇ KART: Create · Rosso's Picks · Liked ──
          Tam 1:1:1 eşit genişlik ve yükseklikte simetrik Bento grid (§1:1:1).
          `Rosso's Picks`: mor-amber ışıltısı ile öne çıkar (Von Restorff etkisi). */}
      <View style={styles.heroCards}>
        <HeroCard
          icon="add"
          title="Create"
          desc="Create · automation"
          onPress={() => navigation.navigate('CreatePlaylist')}
        />
        <HeroCard
          icon="sparkles"
          title="Rosso's Picks"
          desc="Your day's vibes"
          mood
          onPress={() => navigation.navigate('Mood')}
        />
        <HeroCard
          icon="heart"
          title="Liked"
          desc="Favorite tracks"
          onPress={() => navigation.navigate('LikedSongs')}
        />
      </View>

      {playlists.isLoading ? null : list.length > 0 ? (
        <>
          <View style={styles.tileRow}>
            <StatTile value={formatNumber(list.length)} label="Lists" style={styles.tile} />
            <StatTile value={formatNumber(totalTracks)} label="Song" style={styles.tile} />
          </View>

          {/* ── FAZ 15.4: ARAMA ──
              Web'de var, mobilde YOKTU. 142 listede aradığını bulmanın tek
              yolu kaydırmaktı. §6.2: 44pt dokunma yüksekliği. */}
          <View style={styles.searchWrap}>
            <Ionicons name="search" size={17} color={colors.textTertiary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search your playlists"
              placeholderTextColor={colors.textTertiary}
              style={styles.searchInput}
              accessibilityLabel="Search playlists"
              returnKeyType="search"
              autoCorrect={false}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => setQuery('')}
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                hitSlop={12}
              >
                <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
              </Pressable>
            ) : null}
          </View>

          <View style={styles.sortWrap}>
            <SegmentedControl
              label="Sort"
              value={sort}
              onChange={setSort}
              options={[
                { value: 'name', label: 'By name' },
                { value: 'size', label: 'By size' },
                { value: 'recent', label: 'Yeni' },
              ]}
            />
          </View>

          <View style={styles.listHead}>
            <SectionHeader title={`${formatNumber(gorunen.length)} liste`} />
            {/* Klasör düğmesi yalnız klasörlenebilir liste VARSA çizilir —
                hiçbir şeyi gruplamayan bir düğme gürültüdür. Arama sırasında
                pasifleşir (§Recognition > Recall #12: eylem gizlenmez). */}
            {klasorlenebilir ? (
              <Pressable
                onPress={() => setFolderMode((v) => !v)}
                disabled={Boolean(query.trim())}
                accessibilityRole="switch"
                accessibilityState={{ checked: klasorluGorunum, disabled: Boolean(query.trim()) }}
                accessibilityLabel="Year folders"
                hitSlop={10}
                /* K2: görünüm modu değişimi — seçim haptiği (§13.1). */
                onPressIn={() => haptics.selection()}
                style={({ pressed }) => [
                  styles.folderBtn,
                  klasorluGorunum && styles.folderBtnOn,
                  Boolean(query.trim()) && styles.folderBtnOff,
                  pressed && styles.pressed,
                ]}
              >
                <Ionicons
                  name={klasorluGorunum ? 'folder' : 'folder-outline'}
                  size={15}
                  color={klasorluGorunum ? colors.accent : colors.textTertiary}
                />
                <Text
                  variant="eyebrow"
                  color={klasorluGorunum ? colors.accent : colors.textTertiary}
                >
                  Years
                </Text>
              </Pressable>
            ) : null}
          </View>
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
          data={satirlar}
          keyExtractor={(satir) =>
            satir.tip === 'klasor' ? `yil-${satir.yil}` : satir.playlist.id
          }
          ListHeaderComponent={header}
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: space[16] + insets.bottom },
          ]}


          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            query.trim() ? (
              /* Arama sonucu boş — "hiç listen yok" demek YANLIŞ olurdu,
                 kullanıcının 142 listesi var. Farklı durum, farklı metin. */
              <EmptyState
                icon="search-outline"
                title="No matching playlists"
                body={`No results for "${query.trim()}". Try another name.`}
                action="Clear search"
                onAction={() => setQuery('')}
              />
            ) : (
              <EmptyState
                icon="list-outline"
                title="No playlists yet"
                body="Your lists show up here once your Spotify account is connected."
              />
            )
          }
          renderItem={({ item: satir, index }) =>
            satir.tip === 'klasor' ? (
              <YilKlasoru
                yil={satir.yil}
                adet={satir.adet}
                kapali={satir.kapali}
                onPress={() => yilAcKapa(satir.yil)}
              />
            ) : (
              <PlaylistItem
                playlist={satir.playlist}
                // Klasör başlığından hemen sonraki satırda ayraç istemiyoruz —
                // başlığın kendi kenarlığı zaten ayırıyor, çift çizgi olurdu.
                showDivider={index > 0 && satirlar[index - 1]?.tip === 'liste'}
                onPress={() =>
                  navigation.navigate('PlaylistDetail', {
                    playlistId: satir.playlist.id,
                    name: satir.playlist.name,
                  })
                }
              />
            )
          }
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
    `${formatNumber(playlist.trackCount)} songs`,
    synced ? `${synced} synced` : null,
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
  /* K2: hero kartı bir KART — ölçek dokunma dili (`usePressPhysics`). */
  const bas = usePressPhysics('card')

  return (
    <Pressable
      onPress={onPress}
      {...bas.handlers}
      accessibilityRole="button"
      accessibilityLabel={`${title} — ${desc}`}
      style={({ pressed }) => [
        styles.heroPressable,
        bas.reduceMotion && pressed && styles.pressed,
      ]}
    >
      <Animated.View
        style={[styles.heroCard, mood && styles.heroCardMood, bas.style]}
      >
        <View style={[styles.heroIcon, mood && styles.heroIconMood]}>
          <Ionicons name={icon} size={18} color={mood ? '#FFB800' : colors.accent} />
        </View>
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Text variant="heading" numberOfLines={1} style={[styles.heroTitle, mood && styles.heroTitleMood]}>
            {title}
          </Text>
          <Text variant="eyebrow" numberOfLines={2} style={styles.heroDesc}>
            {desc}
          </Text>
        </View>
      </Animated.View>
    </Pressable>
  )
}

/**
 * Yıl klasörü başlığı — açılır/kapanır (FAZ 15.4).
 *
 * §6.2: 44pt dokunma yüksekliği. §11: yalnız `opacity` animasyonu; ok işareti
 * için ayrı bir dönüş animasyonu kurmuyoruz — ikon değişimi yeterli ve
 * layout animasyonu pahalı.
 */
const YilKlasoru = React.memo(function YilKlasoru({
  yil,
  adet,
  kapali,
  onPress,
}: {
  yil: string
  adet: number
  kapali: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      onPress={onPress}
      /*
       * K2: klasör açma/kapama bir DURUM değişimidir (§13.1 Causality) —
       * seçim haptiği hak eder. Gezinme değil, görünürlük değiştiriyor.
       */
      onPressIn={() => haptics.selection()}
      accessibilityRole="button"
      accessibilityState={{ expanded: !kapali }}
      accessibilityLabel={`${yil} folder, ${adet} playlists`}
      accessibilityHint={kapali ? 'Open' : 'Close'}
      style={({ pressed }) => [styles.folderRow, pressed && styles.pressed]}
    >
      <Ionicons
        name={kapali ? 'chevron-forward' : 'chevron-down'}
        size={16}
        color={colors.textSecondary}
      />
      <Text variant="heading" style={styles.folderYear}>
        {yil}
      </Text>
      <Text variant="eyebrow">{formatNumber(adet)} liste</Text>
    </Pressable>
  )
})

const styles = StyleSheet.create({
  heroCards: { flexDirection: 'row', gap: space[2], marginTop: space[5] },
  heroPressable: {
    flex: 1,
  },
  heroCard: {
    flex: 1,
    minHeight: 110,
    padding: space[3],
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderTopColor: colors.litHighlightStrong,
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    justifyContent: 'space-between',
    ...shadow.card,
  },
  /** Rosso's Picks: Von Restorff etkisi — canlı mor-amber ışıltısı */
  heroCardMood: {
    backgroundColor: 'rgba(124, 92, 255, 0.12)',
    borderColor: 'rgba(255, 184, 0, 0.35)',
    borderTopColor: 'rgba(255, 200, 80, 0.85)',
    shadowColor: '#7C5CFF',
    shadowOpacity: 0.32,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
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
  heroIconMood: {
    backgroundColor: 'rgba(255, 184, 0, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 184, 0, 0.4)',
  },
  heroTitle: { letterSpacing: 0.3 },
  heroTitleMood: { color: '#FFF8E7' },
  heroDesc: { marginTop: 2, lineHeight: 14 },
  pressed: { opacity: 0.72 },
  title: { marginTop: space[1], marginBottom: space[2] },
  loadingWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[4] },
  tile: { flex: 1 },
  sortWrap: { marginTop: space[3], marginBottom: space[6] },
  /** Arama kutusu — §6.2 dokunma yüksekliği 44pt (FAZ 15.4). */
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginTop: space[5],
    paddingHorizontal: space[4],
    minHeight: 44,
    backgroundColor: colors.bgSunken,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    color: colors.textPrimary,
    fontSize: 16, // §5: gövde ≥16px — küçültmek iOS'ta otomatik zoom tetikler
    paddingVertical: space[2],
  },
  listHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  folderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[3],
    minHeight: 34,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  folderBtnOn: { borderColor: colors.accent, backgroundColor: colors.accentSubtle },
  folderBtnOff: { opacity: 0.4 },
  /** Klasör başlığı — üstten ince ayraçla önceki bloktan ayrışır. */
  folderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    minHeight: 48,
    marginTop: space[4],
    paddingTop: space[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  folderYear: { flex: 1 },
  itemWrap: {},
  offlineBanner: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    alignItems: 'center',
    marginBottom: space[2],
  },
})

