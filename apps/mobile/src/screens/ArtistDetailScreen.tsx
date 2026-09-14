/**
 * Sanatçı detayı — web `/artist/[name]` karşılığı.
 *
 * 🔴 B2: mobilde bu ekran HİÇ YOKTU (2026-08-07 ölçümü).
 *
 * ⚠ Sanatçı bir TABLO satırı değil, `tracks.artists[]` içindeki bir ad —
 *   bu yüzden URL parametresi id değil, adın kendisi.
 */

import React from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  PressableScale,
  RowPressable,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useArtistDetail } from '@/lib/catalog'
import { formatNumber } from '@/lib/format'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { colors, radius, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<SharedDetailParams, 'ArtistDetail'>

export function ArtistDetailScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<SharedDetailParams>>()
  const { artistName } = route.params
  const q = useArtistDetail(artistName)

  if (q.isLoading) {
    return (
      <Screen>
        <ScreenScroll>
          <SkeletonCard lines={4} height={200} />
        </ScreenScroll>
      </Screen>
    )
  }

  if (q.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load artist"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void q.refetch()}
        />
      </Screen>
    )
  }

  const a = q.data
  if (!a) {
    return (
      <Screen>
        <EmptyState title={artistName} body="This artist is not in the catalog." />
      </Screen>
    )
  }

  return (
    <Screen artworkUrl={a.imageUrl}>
      <ScreenScroll>
        {/* ── 1. Hero Kimlik ── */}
        <FadeIn>
          <View style={styles.hero}>
            <View style={styles.heroAvatarWrapper}>
              <CoverArt
                url={a.imageUrl}
                title={a.name}
                isArtistCard={true}
                size={136}
                radius={radius.full}
              />
            </View>
            <Text variant="title" style={styles.title} numberOfLines={2}>
              {a.name}
            </Text>
            {a.genres.length > 0 ? (
              <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[1] }} numberOfLines={2}>
                {a.genres.slice(0, 4).join(' · ')}
              </Text>
            ) : null}
          </View>
        </FadeIn>

        {/* ── 2. İstatistikler ── */}
        <FadeIn delay={60}>
          <View style={styles.tileRow}>
            <StatTile value={formatNumber(a.trackCount)} label="Catalog songs" style={styles.tile} />
            {a.playCount > 0 ? (
              <StatTile value={formatNumber(a.playCount)} label="Your plays" style={styles.tile} />
            ) : (
              <StatTile
                value={a.genres.length > 0 ? formatNumber(a.genres.length) : '—'}
                label="Genres"
                style={styles.tile}
              />
            )}
          </View>
        </FadeIn>

        {/* ── 3. En Çok Dinlenen 5 Parça ── */}
        {a.topTracks.length > 0 ? (
          <FadeIn delay={100}>
            <View style={styles.section}>
              <SectionHeader title="Top songs" />
              <CinematicCard>
                {a.topTracks.map((t, i) => (
                  <React.Fragment key={t.trackId}>
                    {i > 0 ? <Divider /> : null}
                    <RowPressable
                      onPress={() =>
                        navigation.navigate('TrackDetail', { trackId: t.trackId, title: t.title })
                      }
                      accessibilityLabel={t.title}
                      accessibilityHint="Open song details"
                    >
                      <View style={styles.trackRow}>
                        <Text variant="num" color={colors.textTertiary} style={styles.trackIndex}>
                          {i + 1}
                        </Text>
                        <CoverArt
                          url={t.imageUrl}
                          title={t.title}
                          subtitle={a.name}
                          trackId={t.trackId}
                          size={44}
                          radius={radius.sm}
                        />
                        <View style={styles.trackBody}>
                          <Text variant="body" numberOfLines={1}>
                            {t.title}
                          </Text>
                          {t.playCount > 0 ? (
                            <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
                              {formatNumber(t.playCount)} plays
                            </Text>
                          ) : null}
                        </View>
                      </View>
                    </RowPressable>
                  </React.Fragment>
                ))}
              </CinematicCard>
            </View>
          </FadeIn>
        ) : null}

        {/* ── 4. Albüm Diskografisi (Yatay Kaydırma Rafı) ── */}
        {a.albums && a.albums.length > 0 ? (
          <FadeIn delay={140}>
            <View style={styles.section}>
              <SectionHeader title="Discography" />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.shelfScroll}
              >
                {a.albums.map((album) => (
                  <PressableScale
                    key={album.name}
                    style={styles.shelfCard}
                    onPress={() =>
                      navigation.navigate('AlbumDetail', {
                        albumName: album.name,
                        artistName: a.name,
                      })
                    }
                    accessibilityLabel={album.name}
                    accessibilityHint="Open album details"
                  >
                    <View style={styles.albumThumbWrapper}>
                      <CoverArt
                        url={album.imageUrl}
                        title={album.name}
                        subtitle={a.name}
                        size={120}
                        radius={16}
                      />
                    </View>
                    <Text variant="body" numberOfLines={1} style={{ marginTop: space[2], fontWeight: '600' }}>
                      {album.name}
                    </Text>
                    {album.releaseYear ? (
                      <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
                        {album.releaseYear}
                      </Text>
                    ) : null}
                  </PressableScale>
                ))}
              </ScrollView>
            </View>
          </FadeIn>
        ) : null}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: space[4] },
  heroAvatarWrapper: {
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    padding: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.5,
    shadowRadius: 24,
    elevation: 8,
  },
  title: { marginTop: space[4], textAlign: 'center' },
  section: { marginTop: space[8] },
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },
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
  shelfScroll: {
    gap: space[3],
    paddingVertical: space[2],
  },
  shelfCard: {
    width: 120,
  },
  albumThumbWrapper: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    padding: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 4,
  },
})
