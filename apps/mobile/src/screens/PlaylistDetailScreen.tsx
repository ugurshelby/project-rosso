import React, { useMemo } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import {
  CinematicCard,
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

  const header = (
    <View style={styles.header}>
      <CinematicCard style={styles.heroCard}>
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
              {/* FAZ 16.3: bir kısmının süresi bilinmiyorsa "~" ile yaklaşık
                  olduğunu söyle. Kesin sayı iddiası, eksik veriyle yalan olur. */}
              {totalMinutes > 0
                ? ` · ${eksikSure > 0 ? '~' : ''}${formatMinutesHuman(totalMinutes)}`
                : ''}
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
      </CinematicCard>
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
  header: { marginBottom: space[5] },
  loadingWrap: { paddingHorizontal: space[5], paddingTop: space[4] },
  listContent: { paddingHorizontal: space[5], paddingTop: space[4] },
  heroCard: {},
  heroRow: { flexDirection: 'row', gap: space[4] },
  heroBody: { flex: 1, minWidth: 0 },
  description: { marginTop: space[4] },
})
