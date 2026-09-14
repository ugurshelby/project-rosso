/**
 * Tek bir "an" listesi — web `/playlists/mood/[key]` karşılığı. **FAZ 12.3**
 *
 * 🔴 ÖNCEKİ HÂL: 24 satır, `PreparingState`. Paket canlıda hazırdı (50 şarkı).
 *
 * 2026-08-11 (Efendim, gece oturumu): playlist detay hero'suyla AYNI
 * hiyerarşi taşındı — eskiden bu ekranda kapak HİÇ YOKTU (yalnız eyebrow/
 * title/tagline metni), şimdi `PlaylistDetailScreen`'le birebir aynı sahne
 * (büyük kapak → eyebrow → başlık → tagline → meta). Kapak `mood-cover-
 * art.ts`'teki vibe-cards görseli (web'in `MoodHero`sunun kullandığı
 * `moodCoverSrc` ile aynı sözlük), `ArtworkAtmosphere` zemini de bundan
 * türüyor.
 *
 * ⚠ §19.7 ayrımı burada uygulanıyor:
 *   `null` (paket yok)  → `PreparingState` ✅ dürüst
 *   `[]`  (paket boş)   → `EmptyState`
 *   dolu                → liste
 */

import React, { useState } from 'react'
import { ActivityIndicator, FlatList, Pressable, StyleSheet, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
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
import { CoverArt } from '@/components/cover-art'
import { moodByKey, useMoodTracks } from '@/lib/mood'
import { moodCoverUri } from '@/lib/mood-cover-art'
import { getWebBase, hasWebBase } from '@/lib/web-base'
import { formatNumber } from '@/lib/format'
import { createMoodPlaylist } from '@/lib/api-client'
import { haptics } from '@/theme/physics'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, shadow, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<LibraryStackParams, 'MoodDetail'>

export function MoodDetailScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const { moodKey, label } = route.params
  const mood = moodByKey(moodKey)
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(false)
  const tracks = useMoodTracks(moodKey)
  // recap-cover.ts'teki `webBase ? uri(...) : null` deseniyle aynı —
  // `EXPO_PUBLIC_WEB_BASE` tanımsızsa (FAZ 10 K1) bozuk relatif yol yerine
  // `CoverArt`/`Screen`'in kendi fallback'ine düşülür.
  // ⚠ `mood.key` kullanılır — route param'ı ham `string` (navigasyon
  // tipinde MoodKey union'ına daraltılmamış), `moodByKey` doğrulanmış
  // `MoodKey`'i verir.
  const coverUri = mood && hasWebBase() ? moodCoverUri(mood.key, getWebBase()) : null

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
          title="Could not load list"
          body="Check your connection and try again."
          action="Try again"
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
    // §19.4 — zemin kapaktan türer, playlist detayla aynı desen.
    <Screen artworkUrl={coverUri}>
      <FlatList
        data={list}
        keyExtractor={(t, i) => t.trackId ?? `${t.title}-${i}`}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.hero}>
            <CoverArt
              url={coverUri}
              title={label}
              subtitle="Rosso"
              size={200}
              radius={radius.lg}
              style={styles.heroCover}
            />
            <Text variant="eyebrow" style={styles.heroEyebrow}>
              {mood?.emoji ? `${mood.emoji} ROSSO · AN` : 'ROSSO · AN'}
            </Text>
            <Text variant="display" numberOfLines={3} style={styles.heroTitle}>
              {label}
            </Text>
            {mood?.tagline ? (
              <Text variant="body" color={colors.textSecondary} numberOfLines={2} style={styles.description}>
                {mood.tagline}
              </Text>
            ) : null}
            {/* Sayı GERÇEK sonuçtan gelir — web'in dersi: "50 şarkı" diye
                sabit yazmak, verisi az kullanıcıya yalan söylemek olurdu. */}
            <Text variant="label" color={colors.textSecondary} style={styles.heroMeta}>
              {formatNumber(list.length)} songs · from your data
            </Text>

            {/* Add to Spotify Action */}
            <Pressable
              onPress={async () => {
                if (added || adding) return
                setAdding(true)
                haptics.selection()
                try {
                  const res = await createMoodPlaylist(moodKey)
                  if (res.ok || res.result?.outcomes?.length) {
                    setAdded(true)
                    haptics.success()
                  } else {
                    haptics.warning()
                  }
                } catch {
                  haptics.warning()
                } finally {
                  setAdding(false)
                }
              }}
              disabled={adding || added || list.length === 0}
              style={({ pressed }) => [
                styles.detailAddBtn,
                added && styles.detailAddBtnDone,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Add ${label} to Spotify`}
            >
              {adding ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : added ? (
                <>
                  <Ionicons name="checkmark-circle" size={17} color="#10B981" />
                  <Text variant="body" style={styles.detailAddBtnTextDone}>
                    Added to Spotify
                  </Text>
                </>
              ) : (
                <>
                  <Ionicons name="add" size={18} color="#FFFFFF" />
                  <Text variant="body" style={styles.detailAddBtnText}>
                    Add to Spotify
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            title="No songs for this moment"
            body="Your listening pattern has not given this moment enough data yet. It will fill in as you listen more."
          />
        }
        renderItem={({ item, index }) => (
          <CatalogRow
            index={index + 1}
            title={item.title}
            subtitle={item.artistName}
            imageUrl={item.imageUrl}
            value={formatNumber(item.playCount)}
            valueHint="plays"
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
  hero: { alignItems: 'center', paddingTop: space[4], marginBottom: space[6] },
  heroCover: { marginBottom: space[4] },
  heroEyebrow: { textAlign: 'center' },
  heroTitle: { textAlign: 'center', marginTop: space[1] },
  description: { textAlign: 'center', marginTop: space[3], paddingHorizontal: space[4] },
  heroMeta: { textAlign: 'center', marginTop: space[3] },
  detailAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginTop: space[4],
    paddingHorizontal: space[5],
    paddingVertical: space[2],
    borderRadius: radius.full,
    backgroundColor: colors.accent,
    ...shadow.card,
  },
  detailAddBtnDone: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  detailAddBtnText: {
    fontWeight: '700',
    color: '#FFFFFF',
    fontSize: 14,
  },
  detailAddBtnTextDone: {
    fontWeight: '600',
    color: '#10B981',
    fontSize: 14,
  },
  pressed: {
    opacity: 0.72,
  },
})
