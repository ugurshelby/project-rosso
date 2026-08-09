/**
 * Tek bir "an" listesi — web `/playlists/mood/[key]` karşılığı. **FAZ 12.3**
 *
 * 🔴 ÖNCEKİ HÂL: 24 satır, `PreparingState`. Paket canlıda hazırdı (50 şarkı).
 *
 * ⚠ §19.7 ayrımı burada uygulanıyor:
 *   `null` (paket yok)  → `PreparingState` ✅ dürüst
 *   `[]`  (paket boş)   → `EmptyState`
 *   dolu                → liste
 */

import React from 'react'
import { FlatList, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  EmptyState,
  PreparingState,
  Screen,
  SkeletonList,
  Text,
} from '@/components/ui'
import { CatalogRow } from '@/components/catalog'
import { moodByKey, useMoodTracks } from '@/lib/mood'
import { formatNumber } from '@/lib/format'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<LibraryStackParams, 'MoodDetail'>

export function MoodDetailScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const { moodKey, label } = route.params
  const mood = moodByKey(moodKey)
  const tracks = useMoodTracks(moodKey)

  if (tracks.isLoading) {
    return (
      <Screen>
        <View style={styles.content}>
          <SkeletonList rows={8} />
        </View>
      </Screen>
    )
  }

  if (tracks.isError) {
    return (
      <Screen>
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

  // `null` = paket henüz üretilmedi. BURADA "hazırlanıyor" demek doğrudur —
  // gerçekten veri bekleniyor (§19.7).
  //
  // ⚠ `undefined` de aynı dala düşer: `isLoading`/`isError` yukarıda
  //   ayıklandıktan sonra veri hâlâ yoksa gösterecek bir şey yok demektir.
  const list = tracks.data
  if (!list) {
    return (
      <Screen>
        <View style={styles.content}>
          <PreparingState what={label} />
        </View>
      </Screen>
    )
  }

  return (
    <Screen>
      <FlatList
        data={list}
        keyExtractor={(t, i) => t.trackId ?? `${t.title}-${i}`}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text variant="eyebrow">{mood?.emoji ? `${mood.emoji} AN` : 'AN'}</Text>
            <Text variant="title" style={{ marginTop: space[1] }}>
              {label}
            </Text>
            {mood?.tagline ? (
              <Text
                variant="body"
                color={colors.textSecondary}
                style={{ marginTop: space[2], lineHeight: 22 }}
              >
                {mood.tagline}
              </Text>
            ) : null}
            {/* Sayı GERÇEK sonuçtan gelir — web'in dersi: "50 şarkı" diye
                sabit yazmak, verisi az kullanıcıya yalan söylemek olurdu. */}
            <Text variant="eyebrow" style={{ marginTop: space[3] }}>
              {formatNumber(list.length)} şarkı
            </Text>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="Bu an için şarkı çıkmadı"
            body="Dinleme örüntün bu ana yeterince veri vermemiş. Daha fazla dinledikçe dolacak."
          />
        }
        renderItem={({ item, index }) => (
          <CatalogRow
            index={index + 1}
            title={item.title}
            subtitle={item.artistName}
            imageUrl={item.imageUrl}
            value={formatNumber(item.playCount)}
            valueHint="çalma"
            // B2 panzehiri: her satır detaya gider. `trackId` yoksa bile
            // liste satırı tıklanabilir kalmamalı — o yüzden koşullu.
            onPress={() => {
              if (!item.trackId) return
              navigation.navigate('TrackDetail', { trackId: item.trackId, title: item.title })
            }}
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
  header: { paddingTop: space[4], paddingBottom: space[6] },
})
