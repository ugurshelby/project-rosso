import React, { useMemo } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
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
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'

type Props = NativeStackScreenProps<LibraryStackParams, 'PlaylistDetail'>

/**
 * Çalma listesi detayı — web `/playlists/[id]` karşılığı.
 *
 * 2026-08-11 (Efendim, gece oturumu — ekran görüntüsüyle yakaladı): mobil
 * bu ekranı web'den TAMAMEN AYRI bir tasarımda tutuyordu — küçük
 * `CinematicCard` içinde 88px kapak, kart kenarlığı. Web ise büyük tam-
 * genişlik "hero sahne" (200px+ kapak, kapaktan türeyen atmosfer zemin,
 * büyük başlık). Efendim: "mobil app için de birebir web gibi en yeni ve
 * güncel playlist detay sayfası tasarımını görmek isterim."
 *
 * Artık header KART DEĞİL — açık sahne, web'in `.heroStage`/`.heroInfo`
 * hiyerarşisiyle aynı sırada: büyük kapak → eyebrow → başlık (display) →
 * açıklama → meta satırı. Zemin zaten `ArtworkAtmosphere` ile kapaktan
 * türüyordu (`Screen artworkUrl`), o değişmedi — eksik olan hero İÇERİĞİYDİ.
 *
 * Spotify liste hiyerarşisi (design.md §1): sıra + kapak + ad + süre.
 * Yoğunluk modu Index — uzun liste, sıkı satır.
 */
export function PlaylistDetailScreen({ route }: Props) {
  const { playlistId } = route.params
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const tracks = usePlaylistTracks(playlistId)
  const playlists = usePlaylists()
  const insets = useSafeAreaInsets()

  const playlist = (playlists.data ?? []).find((p) => p.id === playlistId) ?? null
  // `?? []` her render'da yeni dizi üretir → memo tutmaz. Önce data'yı memola.
  const rows = useMemo(() => tracks.data ?? [], [tracks.data])

  /**
   * Toplam süre + kaç şarkının süresi biliniyor.
   *
   * 🔴 FAZ 16.3: eski kod bilinmeyen süreyi **0 sayıp** toplama katıyordu ve
   *    sonucu kesin bir sayı gibi gösteriyordu. Ölçüldü: katalogun %13,2'sinde
   *    `duration_ms` NULL. 100 şarkılık bir listede 13'ü eksikse toplam
   *    sistematik olarak **düşük** çıkıyor ama arayüz bunu söylemiyordu —
   *    "yazılıyor ama okunmuyor" hatasının ölçüm kardeşi.
   *
   *    Artık eksik sayısı da biliniyor; başlık "~" ile yaklaşık olduğunu
   *    söylüyor (aşağıda). Sayıyı düzeltemeyiz — veri yok; ama **yanlış
   *    kesinlik** iddiasından vazgeçebiliriz.
   */
  const { totalMinutes, eksikSure } = useMemo(() => {
    let ms = 0
    let eksik = 0
    for (const t of rows) {
      if (t.durationMs) ms += t.durationMs
      else eksik += 1
    }
    return { totalMinutes: Math.round(ms / 60000), eksikSure: eksik }
  }, [rows])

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

  // Web `.heroMeta`ile aynı sıra: şarkı sayısı · süre · platform — açıklama
  // varsa bile HER ZAMAN görünür (eskiden açıklama varsa bu satır hiç
  // basılmıyordu, web'de de aynı hata düzeltilmişti).
  const metaParts = [
    `${formatNumber(playlist?.trackCount ?? rows.length)} şarkı`,
    totalMinutes > 0 ? `${eksikSure > 0 ? '~' : ''}${formatMinutesHuman(totalMinutes)}` : null,
    playlist?.syncedAt ? `${formatRelativeTime(playlist.syncedAt)} eşitlendi` : null,
  ].filter(Boolean)

  const header = (
    <View style={styles.hero}>
      <CoverArt
        url={playlist?.coverUrl}
        title={playlist?.name ?? route.params.name}
        subtitle={playlist?.platform}
        size={200}
        radius={radius.lg}
        style={styles.heroCover}
      />
      <Text variant="eyebrow" style={styles.heroEyebrow}>
        ÇALMA LİSTESİ
      </Text>
      <Text variant="display" numberOfLines={3} style={styles.heroTitle}>
        {playlist?.name ?? route.params.name}
      </Text>
      {playlist?.description ? (
        <Text variant="body" color={colors.textSecondary} numberOfLines={2} style={styles.description}>
          {playlist.description}
        </Text>
      ) : null}
      <Text variant="label" color={colors.textSecondary} style={styles.heroMeta}>
        {metaParts.join(' · ')}
      </Text>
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
    /* §19.4 — zemin listenin KAPAĞINDAN türer. `atmosphere={false}` idi:
       yani bu ekranda hiç atmosfer yoktu, düz siyahtı. Kapak varsa bulanık
       kopyası zemin olur; yoksa `CinematicBackground`'a düşer. */
    <Screen artworkUrl={playlist?.coverUrl}>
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
            {/* Satır TIKLANABİLİR (FAZ 3, B2): 2026-08-07 ölçümünde bu
                ekranda 0 `onPress` vardı — hiçbir şarkıya dokunulamıyordu.
                Katalogda karşılığı olmayan satır (trackId null) basılamaz. */}
            <Pressable
              onPress={
                item.trackId
                  ? () =>
                      navigation.navigate('TrackDetail', {
                        trackId: item.trackId!,
                        title: item.title,
                      })
                  : undefined
              }
              disabled={!item.trackId}
              accessibilityRole={item.trackId ? 'button' : undefined}
              accessibilityLabel={item.artist ? `${item.title}, ${item.artist}` : item.title}
              accessibilityHint={item.trackId ? 'Şarkı detayını aç' : undefined}
              style={({ pressed }) => (pressed ? styles.rowPressed : undefined)}
            >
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
                /*
                 * 🔴 FAZ 16.3 — Efendim: *"bazı şarkıda süre var, bazısında
                 *    yok."* Ölçüm (2026-08-09): `tracks`'in **%13,2'sinde
                 *    `duration_ms` NULL** (31.694'ün 4.199'u).
                 *
                 *    Eski kod o satırlarda alanı TAMAMEN atlıyordu — liste
                 *    sağ kenarı düzensiz görünüyordu ve kullanıcı "neden bu
                 *    şarkının süresi yok?" diye düşünüyordu.
                 *
                 *    Artık boşluk `—` ile işaretleniyor: bilgi yok olduğu
                 *    AÇIKÇA söyleniyor, hizalama korunuyor. Süre uydurmak
                 *    (ortalama vermek gibi) yalan olurdu.
                 */
                value={item.durationMs ? formatDuration(item.durationMs) : '—'}
              />
            </Pressable>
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
  rowPressed: { opacity: 0.72 },
  loadingWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  /** Web `.heroStage`/`.heroInfo` karşılığı — kart DEĞİL, açık sahne.
   * Ortalanmış: mobilde yan yana (kapak+metin) sütun sığmaz, web'in
   * `@media (max-width: 768px) { flex-direction: column; align-items: center }`
   * dalıyla aynı düzen. */
  hero: { alignItems: 'center', marginBottom: space[6] },
  heroCover: { marginBottom: space[4] },
  heroEyebrow: { textAlign: 'center' },
  heroTitle: { textAlign: 'center', marginTop: space[1] },
  description: { textAlign: 'center', marginTop: space[3], paddingHorizontal: space[4] },
  heroMeta: { textAlign: 'center', marginTop: space[3] },
})
