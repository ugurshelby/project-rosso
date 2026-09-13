/**
 * Sanatçı detayı — web `/artist/[name]` karşılığı.
 *
 * 🔴 B2: mobilde bu ekran HİÇ YOKTU (2026-08-07 ölçümü).
 *
 * ⚠ Sanatçı bir TABLO satırı değil, `tracks.artists[]` içindeki bir ad —
 *   bu yüzden URL parametresi id değil, adın kendisi.
 */

import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack'
import {
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  ListRow,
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
        <FadeIn>
          <View style={styles.hero}>
            {/* Sanatçı kapağı YUVARLAK — Spotify alışkanlığı (Jakob) */}
            <CoverArt
              url={a.imageUrl}
              title={a.name}
              isArtistCard={true}
              size={132}
              radius={radius.full}
            />
            <Text variant="title" style={styles.title} numberOfLines={2}>
              {a.name}
            </Text>
            {a.genres.length > 0 ? (
              <Text variant="label" color={colors.textSecondary} numberOfLines={2}>
                {a.genres.slice(0, 3).join(' · ')}
              </Text>
            ) : null}
          </View>
        </FadeIn>

        <FadeIn delay={60}>
          <View style={styles.tileRow}>
            <StatTile value={formatNumber(a.trackCount)} label="Song" style={styles.tile} />
            <StatTile
              value={a.genres.length > 0 ? formatNumber(a.genres.length) : '—'}
              label="Genre"
              style={styles.tile}
            />
          </View>
        </FadeIn>

        {a.topTracks.length > 0 ? (
          <FadeIn delay={100}>
            <View style={styles.section}>
              <SectionHeader title="Songs" />
              <CinematicCard>
                {a.topTracks.map((t, i) => (
                  <React.Fragment key={t.trackId}>
                    {i > 0 ? <Divider /> : null}
                    <ListRow
                      index={i + 1}
                      leading={
                        <CoverArt url={t.imageUrl} title={t.title} subtitle={a.name} trackId={t.trackId} size={44} />
                      }
                      title={t.title}
                      onPress={() =>
                        navigation.navigate('TrackDetail', { trackId: t.trackId, title: t.title })
                      }
                    />
                  </React.Fragment>
                ))}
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
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },
})
