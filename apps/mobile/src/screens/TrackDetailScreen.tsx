/**
 * Şarkı detayı — web `/track/[id]` karşılığı.
 *
 * 🔴 B2: mobilde bu ekran HİÇ YOKTU (2026-08-07 ölçümü). Efendim:
 *    *"app'te hiçbir şekilde açılmıyor."* FAZ 1'de rota, FAZ 7'de veri.
 *
 * §8 beş durum: yükleniyor · boş · hata · hazırlanıyor · çevrimdışı.
 */

import React from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  Button,
  CinematicCard,
  EmptyState,
  FadeIn,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useTrackDetail, useIsTrackLiked, useToggleTrackLike } from '@/lib/catalog'
import { formatNumber, formatDate } from '@/lib/format'
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { colors, radius, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<SharedDetailParams, 'TrackDetail'>

export function TrackDetailScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<SharedDetailParams>>()
  const { trackId, title } = route.params
  const q = useTrackDetail(trackId)
  const isOffline = useOnlineStatus()


  const t = q.data
  const isLikedQuery = useIsTrackLiked(t?.spotifyId ?? null)
  const toggleLike = useToggleTrackLike(t?.spotifyId ?? null)
  const isLiked = isLikedQuery.data ?? false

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
          title="Could not load song"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void q.refetch()}
        />
      </Screen>
    )
  }

  if (!t) {
    return (
      <Screen>
        <EmptyState
          title={title ?? 'Song not found'}
          body="This song is not in the catalog."
        />
      </Screen>
    )
  }

  const artist = t.artists[0] ?? null

  return (
    <Screen artworkUrl={t.imageUrl}>
      <ScreenScroll>
        {isOffline ? (
          <View style={styles.offlineNotice}>
            <Text variant="label" color={colors.textSecondary}>
              Offline mode · Viewing saved song details
            </Text>
          </View>
        ) : null}

        {/* ── Kimlik ── */}
        <FadeIn>
          <View style={styles.hero}>
            <CoverArt url={t.imageUrl} title={t.title} subtitle={artist} trackId={trackId} size={140} />
            <Text variant="title" style={styles.title} numberOfLines={3}>
              {t.title}
            </Text>
            {artist ? (
              <Text
                variant="body"
                color={colors.accent}
                onPress={() => navigation.navigate('ArtistDetail', { artistName: artist })}
                accessibilityRole="link"
                accessibilityHint="Open artist page"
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

            {/* ── Hızlı Eylemler (Beğen / Spotify) ── */}
            <View style={styles.actionRow}>
              {t.spotifyId ? (
                <Button
                  variant={isLiked ? 'primary' : 'ghost'}
                  icon={isLiked ? 'heart' : 'heart-outline'}
                  label={isLiked ? 'Liked' : 'Like'}
                  onPress={() => {
                    toggleLike.mutate(!isLiked)
                  }}
                  style={styles.actionBtn}
                />

              ) : null}
              {t.spotifyId ? (
                <Button
                  variant="ghost"
                  icon="open-outline"
                  label="Spotify"
                  onPress={() => {
                    const spotifyUrl = `https://open.spotify.com/track/${t.spotifyId}`
                    void Linking.openURL(spotifyUrl).catch(() => {})
                  }}
                  style={styles.actionBtn}
                />
              ) : null}
            </View>
          </View>
        </FadeIn>

        {/* ── Senin bu şarkıyla ilişkin ── */}
        <FadeIn delay={60}>
          <View style={styles.section}>
            <SectionHeader title="For you" />
            <View style={styles.tileRow}>
              <StatTile value={formatNumber(t.playCount)} label="Plays" style={styles.tile} />
              <StatTile
                value={formatDate(t.firstPlayedAt) ?? '—'}
                label="First listen"
                style={styles.tile}
              />
            </View>
            {t.lastPlayedAt ? (
              <CinematicCard style={{ marginTop: space[3] }}>
                <Text variant="eyebrow">Last listen</Text>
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
              <SectionHeader title="Genres" />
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    marginTop: space[4],
  },
  actionBtn: {
    minWidth: 120,
  },
  offlineNotice: {
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingVertical: space[2],
    paddingHorizontal: space[3],
    borderRadius: radius.md,
    alignItems: 'center',
    marginBottom: space[3],
  },
  section: { marginTop: space[8] },
  tileRow: { flexDirection: 'row', gap: space[3] },
  tile: { flex: 1 },
})

