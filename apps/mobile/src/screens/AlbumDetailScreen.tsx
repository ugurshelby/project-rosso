/**
 * Albüm detayı — **FAZ 12.1**
 *
 * 🔴 ÖNCEKİ HÂL: 20 satırlık iskelet, `PreparingState`. Plan bunu "Detay ✅
 *    Album ekranı var" diye tamamlanmış saymıştı; APK turu iddiayı çürüttü.
 *    **Ders: rota sayımı parite ölçmez. Ölçü, ekranın ne GÖSTERDİĞİdir.**
 *
 * §19.4 artwork-driven atmosfer: zemin albümün kapağından türer — kapak
 * bulanık büyük kopya olarak arka plana geçer, üstüne scrim, sonra içerik.
 * Dört detay sayfası için dört ayrı arka plan mantığı YAZILMAZ; ortak
 * `ArtworkAtmosphere` (`Screen artworkUrl=`) türetir.
 */

import React from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack'
import { EmptyState, Screen, SkeletonList, Text } from '@/components/ui'
import { CatalogRow } from '@/components/catalog'
import { CoverArt } from '@/components/cover-art'
import { useAlbumDetail } from '@/lib/catalog'
import { formatNumber } from '@/lib/format'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { colors, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<SharedDetailParams, 'AlbumDetail'>

export function AlbumDetailScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<SharedDetailParams>>()
  const { albumName, artistName } = route.params
  const album = useAlbumDetail(albumName, artistName)

  if (album.isLoading) {
    return (
      <Screen>
        <View style={styles.content}>
          <SkeletonList rows={8} />
        </View>
      </Screen>
    )
  }

  if (album.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load album"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void album.refetch()}
        />
      </Screen>
    )
  }

  const a = album.data
  if (!a) {
    return (
      <Screen>
        {/* §19.7: burada "hazırlanıyor" DEMİYORUZ — veri beklenmiyor,
            albüm katalogda gerçekten bulunamadı. Farklı durum, farklı yüzey. */}
        <EmptyState
          icon="disc-outline"
          title="Album not found"
          body={`"${albumName}" did not match the catalog. Track info may be missing.`}
        />
      </Screen>
    )
  }

  return (
    <Screen artworkUrl={a.imageUrl}>
      <FlatList
        data={a.tracks}
        keyExtractor={(t) => t.trackId}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.hero}>
            <CoverArt url={a.imageUrl} title={a.name} subtitle={a.artistName} size={148} />
            <Text variant="eyebrow" style={{ marginTop: space[5] }}>
              ALBUM
            </Text>
            {/* `title` varyantı §19.6 gereği kendiliğinden ölçekleniyor;
                iki satıra izin veriyoruz çünkü albüm adları uzun olabilir. */}
            <Text variant="title" style={{ marginTop: space[1] }} numberOfLines={2}>
              {a.name}
            </Text>
            {a.artistName ? (
              <Text variant="body" color={colors.textSecondary} style={{ marginTop: space[1] }}>
                {a.artistName}
              </Text>
            ) : null}

            <Text variant="eyebrow" style={{ marginTop: space[3] }}>
              {[
                `${formatNumber(a.tracks.length)} songs`,
                a.releaseYear ? String(a.releaseYear) : null,
                a.playCount > 0 ? `${formatNumber(a.playCount)} plays` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>

            {a.genres.length > 0 ? (
              <Text
                variant="label"
                color={colors.textTertiary}
                style={{ marginTop: space[2] }}
                numberOfLines={2}
              >
                {a.genres.join(' · ')}
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item, index }) => (
          <CatalogRow
            index={index + 1}
            title={item.title}
            subtitle={item.artists[0] ?? a.artistName}
            trackId={item.trackId}
            imageUrl={item.imageUrl || a.imageUrl}
            onPress={() =>
              navigation.navigate('TrackDetail', { trackId: item.trackId, title: item.title })
            }
          />
        )}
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
  hero: { alignItems: 'center', paddingTop: space[6], paddingBottom: space[8] },
})
