/**
 * Şarkı detayı — web `/track/[id]` karşılığı.
 *
 * 🔴 B2: mobilde bu ekran HİÇ YOKTU (2026-08-07 ölçümü). Efendim:
 *    *"app'te hiçbir şekilde açılmıyor."* FAZ 1'de rota, FAZ 7'de veri.
 *
 * §8 beş durum: yükleniyor · boş · hata · hazırlanıyor · çevrimdışı.
 */

import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  CinematicCard,
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useTrackDetail } from '@/lib/catalog'
import { formatNumber, formatDate } from '@/lib/format'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { colors, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<SharedDetailParams, 'TrackDetail'>

export function TrackDetailScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<SharedDetailParams>>()
  const { trackId, title } = route.params
  const q = useTrackDetail(trackId)

  if (q.isLoading) {
    return (
      <Screen>
        <ScreenScroll>
          <SkeletonCard lines={4} height={220} />
        </ScreenScroll>
      </Screen>
    )
  }

  if (q.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Şarkı yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={() => void q.refetch()}
        />
      </Screen>
    )
  }

  const t = q.data
  if (!t) {
    return (
      <Screen>
        <EmptyState
          title={title ?? 'Şarkı bulunamadı'}
          body="Bu şarkı katalogda görünmüyor."
        />
      </Screen>
    )
  }

  const artist = t.artists[0] ?? null

  return (
    <Screen artworkUrl={t.imageUrl}>
      <ScreenScroll>
        {/* ── Kimlik ── */}
        <FadeIn>
          <View style={styles.hero}>
            <CoverArt url={t.imageUrl} title={t.title} subtitle={artist} size={140} />
            <Text variant="title" style={styles.title} numberOfLines={3}>
              {t.title}
            </Text>
            {artist ? (
              <Text
                variant="body"
                color={colors.accent}
                onPress={() => navigation.navigate('ArtistDetail', { artistName: artist })}
                accessibilityRole="link"
                accessibilityHint="Sanatçı sayfasını aç"
              >
                {t.artists.join(', ')}
              </Text>
            ) : null}
            {t.album ? (
              <Text
                variant="label"
                color={colors.textSecondary}
                style={{ marginTop: space[1] }}
                onPress={() =>
                  navigation.navigate('AlbumDetail', {
                    albumName: t.album!,
                    artistName: artist ?? undefined,
                  })
                }
                accessibilityRole="link"
              >
                {t.album}
                {t.releaseYear ? ` · ${t.releaseYear}` : ''}
              </Text>
            ) : null}
          </View>
        </FadeIn>

        {/* ── Senin bu şarkıyla ilişkin ── */}
        <FadeIn delay={60}>
          <View style={styles.section}>
            <SectionHeader title="Senin İçin" />
            <View style={styles.tileRow}>
              <StatTile value={formatNumber(t.playCount)} label="Çalma" style={styles.tile} />
              <StatTile
                value={formatDate(t.firstPlayedAt) ?? '—'}
                label="İlk dinleme"
                style={styles.tile}
              />
            </View>
            {t.lastPlayedAt ? (
              <CinematicCard style={{ marginTop: space[3] }}>
                <Text variant="eyebrow">Son dinleme</Text>
                <Text variant="body" style={{ marginTop: space[1] }}>
                  {formatDate(t.lastPlayedAt) ?? '—'}
                </Text>
              </CinematicCard>
            ) : null}
          </View>
        </FadeIn>

        {/* ── Türler ── */}
        {t.genres.length > 0 ? (
          <FadeIn delay={100}>
            <View style={styles.section}>
              <SectionHeader title="Türler" />
              <CinematicCard>
                <Text variant="body">{t.genres.join(' · ')}</Text>
              </CinematicCard>
            </View>
          </FadeIn>
        ) : null}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: space[4] },
  title: { marginTop: space[4], textAlign: 'center' },
  section: { marginTop: space[8] },
  tileRow: { flexDirection: 'row', gap: space[3] },
  tile: { flex: 1 },
})
