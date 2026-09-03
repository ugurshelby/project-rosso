/**
 * Başkasının profili — web `/u/[username]` karşılığı. **FAZ 12.5**
 *
 * 🔴 ÖNCEKİ HÂL: 27 satırlık iskelet. **Social'da kartların açılmamasının
 *    sebebi buydu** — `onPress` vardı, rota vardı, gittiği yer boştu.
 *
 * 🪞 `profil-sablonu-tam-ayna` kuralı: sahiplik yalnız DÜZENLEME yetkisidir.
 *    `isSelf &&` ile kart gizlenmez; veri yoksa placeholder gösterilir.
 */

import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack'
import {
  Card,
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { CatalogRow, CatalogRowStatic } from '@/components/catalog'
import { UserAvatar } from '@/components/user-avatar'
import { usePublicProfile } from '@/lib/public-profile'
import { useProfilePhoto } from '@/lib/profile-photos'
import { formatNumber } from '@/lib/format'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { colors, space } from '@/theme/tokens'

type Props = NativeStackScreenProps<SharedDetailParams, 'PublicProfile'>

export function PublicProfileScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<SharedDetailParams>>()
  const { username } = route.params
  const q = usePublicProfile(username)
  // FAZ 16.2 — ana profil fotoğrafı (imzalı URL); yoksa gradyan+baş harf.
  const foto = useProfilePhoto(q.data?.userId)

  if (q.isLoading) {
    return (
      <Screen>
        <View style={styles.content}>
          <SkeletonCard lines={4} height={180} />
          <SkeletonCard lines={3} height={120} />
          <SkeletonCard lines={5} height={220} />
        </View>
      </Screen>
    )
  }

  if (q.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load profile"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void q.refetch()}
        />
      </Screen>
    )
  }

  const p = q.data
  if (!p) {
    return (
      <Screen>
        <EmptyState
          icon="person-outline"
          title="Profile not found"
          body={`@${username} is gone, or they may have hidden their profile.`}
        />
      </Screen>
    )
  }

  const ad = p.displayName ?? p.username
  const yerler = [p.city, p.country].filter(Boolean).join(', ')
  const isKurum = [p.occupation, p.university].filter(Boolean).join(' · ')

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={q.isRefetching}
            onRefresh={() => void q.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {/* ── Kimlik ── */}
        <FadeIn>
          <View style={styles.hero}>
            <UserAvatar url={foto.url} name={ad} size={88} />
            <Text variant="title" style={{ marginTop: space[4] }} numberOfLines={2}>
              {ad}
            </Text>
            <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
              @{p.username}
            </Text>

            {p.identityWords.length > 0 ? (
              <Text
                variant="body"
                color={colors.accent}
                style={styles.identity}
                numberOfLines={2}
              >
                {p.identityWords.join(' · ')}
              </Text>
            ) : null}

            {p.bio ? (
              <Text variant="body" color={colors.textSecondary} style={styles.bio}>
                {p.bio}
              </Text>
            ) : null}

            <Text variant="eyebrow" style={{ marginTop: space[3] }}>
              {[p.age ? `${p.age}` : null, yerler || null, isKurum || null, p.zodiac]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          </View>
        </FadeIn>

        {/* ── Takip ── */}
        <FadeIn delay={40}>
          <View style={styles.tileRow}>
            <StatTile value={formatNumber(p.followers)} label="Followers" style={styles.tile} />
            <StatTile value={formatNumber(p.following)} label="Following" style={styles.tile} />
          </View>
        </FadeIn>

        {/* ── Dinleme özeti ──
            🪞 Veri sıfırsa kart GİZLENMEZ, "0" gösterir: gizlemek düzeni
            bozar ve kullanıcı eksik bir sayfa görür. */}
        <FadeIn delay={70}>
          <View style={styles.section}>
            <SectionHeader title="Listening" />
            <CinematicCard>
              <View style={styles.statRow}>
                <StatTile
                  value={formatNumber(p.listeningMinutes1y)}
                  label="Minutes (1 year)"
                  style={styles.tile}
                />
                <StatTile
                  value={formatNumber(p.uniqueArtists)}
                  label="Artist"
                  style={styles.tile}
                />
              </View>
              <View style={[styles.statRow, { marginTop: space[3] }]}>
                <StatTile
                  value={formatNumber(p.uniqueTracks)}
                  label="Song"
                  style={styles.tile}
                />
                <StatTile
                  value={formatNumber(p.genres.length)}
                  label="Genre"
                  style={styles.tile}
                />
              </View>
            </CinematicCard>
          </View>
        </FadeIn>

        {/* ── Türler ── */}
        {p.genres.length > 0 ? (
          <FadeIn delay={100}>
            <View style={styles.section}>
              <SectionHeader title="Their genres" />
              <Card>
                <Text variant="body" color={colors.textSecondary} style={styles.genreText}>
                  {p.genres.slice(0, 8).map((g) => g.genre).join(' · ')}
                </Text>
              </Card>
            </View>
          </FadeIn>
        ) : null}

        {/* ── En çok dinledikleri ── */}
        <FadeIn delay={130}>
          <View style={styles.section}>
            <SectionHeader title="What they play most" />
            {p.topTracks.length === 0 ? (
              <EmptyState
                title="Has not shared yet"
                body="Songs will show here as their taste profile matures."
              />
            ) : (
              <Card>
                {p.topTracks.map((t, i) => (
                  <React.Fragment key={t.trackId ?? `${t.title}-${i}`}>
                    {i > 0 ? <Divider /> : null}
                    {t.trackId ? (
                      <CatalogRow
                        index={t.rank}
                        title={t.title}
                        subtitle={t.artist}
                        onPress={() =>
                          navigation.navigate('TrackDetail', {
                            trackId: t.trackId as string,
                            title: t.title,
                          })
                        }
                      />
                    ) : (
                      /* Katalog eşleşmesi yok → gidecek yer yok. Bilinçli
                         karar (`CatalogRowStatic`), unutulmuş eksik değil. */
                      <CatalogRowStatic index={t.rank} title={t.title} subtitle={t.artist} />
                    )}
                  </React.Fragment>
                ))}
              </Card>
            )}
          </View>
        </FadeIn>
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: space[5], paddingTop: space[4], gap: space[3] },
  hero: { alignItems: 'center', paddingTop: space[4] },
  identity: { marginTop: space[3], textAlign: 'center' },
  bio: { marginTop: space[3], textAlign: 'center', lineHeight: 22 },
  section: { marginTop: space[8] },
  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[6] },
  statRow: { flexDirection: 'row', gap: space[3] },
  tile: { flex: 1 },
  genreText: { lineHeight: 24 },
})
