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
import { Ionicons } from '@expo/vector-icons'
import {
  Button,
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  RowPressable,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { HourlyBarChart } from '@/components/charts'
import { CoverArt } from '@/components/cover-art'
import { useTrackDetail, useIsTrackLiked, useToggleTrackLike } from '@/lib/catalog'
import { formatNumber, formatDate } from '@/lib/format'
import { useOnlineStatus } from '@/lib/hooks/use-online-status'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { fontFamily } from '@/theme/fonts'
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
  const hasListeningPattern = t.hourlyPoints?.some((p) => p.play_count > 0)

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

        {/* ── 1. Hero Kimlik & Squircle Kapak (1px Işık Çerçevesi) ── */}
        <FadeIn>
          <View style={styles.hero}>
            <View style={styles.coverWrapper}>
              <CoverArt
                url={t.imageUrl}
                title={t.title}
                subtitle={artist}
                trackId={trackId}
                size={156}
                radius={24}
              />
            </View>
            <Text variant="title" style={styles.title} numberOfLines={3}>
              {t.title}
            </Text>
            {artist ? (
              <Text
                variant="body"
                color={colors.accent}
                style={{ marginTop: space[1] }}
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

        {/* ── 2. Bento 2'li Blok (Dinleme Sayacı & İlk Dinleme) ── */}
        <FadeIn delay={60}>
          <View style={styles.section}>
            <SectionHeader title="For you" />
            <View style={styles.bentoRow}>
              <CinematicCard style={styles.bentoTile}>
                <Text style={styles.bentoBigValue}>{formatNumber(t.playCount)}</Text>
                <Text variant="eyebrow" color={colors.textTertiary} style={{ marginTop: space[1] }}>
                  PLAYS
                </Text>
              </CinematicCard>
              <CinematicCard style={styles.bentoTile}>
                <Text
                  style={[styles.bentoDateValue, !t.firstPlayedAt && { fontSize: 24 }]}
                  numberOfLines={2}
                >
                  {t.firstPlayedAt
                    ? new Date(t.firstPlayedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      }).toUpperCase()
                    : '—'}
                </Text>
                <Text variant="eyebrow" color={colors.textTertiary} style={{ marginTop: space[1] }}>
                  FIRST LISTEN
                </Text>
              </CinematicCard>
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

        {/* ── 3. Dinleme Dağılım Grafiği (Circadian Saatlik Bar) ── */}
        {hasListeningPattern ? (
          <FadeIn delay={100}>
            <View style={styles.section}>
              <SectionHeader title="Listening pattern" />
              <CinematicCard>
                <HourlyBarChart data={t.hourlyPoints} />
              </CinematicCard>
            </View>
          </FadeIn>
        ) : null}

        {/* ── 4. Albümdeki Diğer Parçalar Listesi ── */}
        {t.albumTracks && t.albumTracks.length > 0 ? (
          <FadeIn delay={130}>
            <View style={styles.section}>
              <SectionHeader
                title={t.album ? `More from ${t.album}` : 'Other tracks in album'}
                action={t.album ? 'View album' : undefined}
                onAction={
                  t.album
                    ? () =>
                        navigation.navigate('AlbumDetail', {
                          albumName: t.album!,
                          artistName: artist ?? undefined,
                        })
                    : undefined
                }
              />
              <CinematicCard>
                {t.albumTracks.map((item, idx) => (
                  <React.Fragment key={item.trackId}>
                    {idx > 0 ? <Divider /> : null}
                    <RowPressable
                      onPress={() =>
                        navigation.push('TrackDetail', {
                          trackId: item.trackId,
                          title: item.title,
                        })
                      }
                      accessibilityLabel={item.title}
                      accessibilityHint="Open song details"
                    >
                      <View style={styles.trackRow}>
                        <Text variant="num" color={colors.textTertiary} style={styles.trackIndex}>
                          {idx + 1}
                        </Text>
                        <CoverArt
                          url={item.imageUrl || t.imageUrl}
                          title={item.title}
                          trackId={item.trackId}
                          size={42}
                          radius={radius.sm}
                        />
                        <View style={styles.trackBody}>
                          <Text variant="body" numberOfLines={1}>
                            {item.title}
                          </Text>
                          <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
                            {artist ?? t.album}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                      </View>
                    </RowPressable>
                  </React.Fragment>
                ))}
              </CinematicCard>
            </View>
          </FadeIn>
        ) : null}

        {/* ── 5. Türler ── */}
        {t.genres.length > 0 ? (
          <FadeIn delay={160}>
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
  coverWrapper: {
    borderRadius: 26,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 8,
  },
  title: { marginTop: space[4], textAlign: 'center' },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    marginTop: space[4],
  },
  actionBtn: {
    minWidth: 124,
    borderRadius: radius.md,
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
  bentoRow: { flexDirection: 'row', gap: space[3] },
  bentoTile: {
    flex: 1,
    minHeight: 96,
    justifyContent: 'center',
  },
  bentoBigValue: {
    fontFamily: fontFamily.analytics,
    fontSize: 34,
    color: colors.textPrimary,
    lineHeight: 38,
  },
  bentoDateValue: {
    fontFamily: fontFamily.analytics,
    fontSize: 22,
    color: colors.textPrimary,
    lineHeight: 26,
  },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 56,
    paddingVertical: space[2],
  },
  trackIndex: {
    width: 22,
    textAlign: 'center',
  },
  trackBody: {
    flex: 1,
    minWidth: 0,
  },
})

