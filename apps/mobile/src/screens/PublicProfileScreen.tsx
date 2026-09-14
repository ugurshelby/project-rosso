/**
 * Başkasının profili — web `/u/[username]` karşılığı.
 *
 * Instagram / Spotify Paritesi:
 * - 1:1 TAM DAİRE avatar (88x88px, 2px border).
 * - Barlow Semi Condensed 700 isim, @username, kimlik etiketleri.
 * - Followers & Following sayaçları (Bebas Neue + Geist Mono).
 * - Action buttons: Follow / Unfollow (accent dolgu) & Message (cam buton).
 * - 2'li SegmentedControl: Highlights (Öne Çıkanlar) & Stats (İstatistikler).
 */

import React, { useState } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps,
} from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Card,
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  Screen,
  ScreenScroll,
  SectionHeader,
  SegmentedControl,
  SkeletonCard,
  StatTile,
  Text,
  usePressPhysics,
} from '@/components/ui'
import { CatalogRow } from '@/components/catalog'
import { CoverArt } from '@/components/cover-art'
import { UserAvatar } from '@/components/user-avatar'
import { usePublicProfile } from '@/lib/public-profile'
import { useProfilePhoto } from '@/lib/profile-photos'
import { formatNumber } from '@/lib/format'
import type { SharedDetailParams } from '@/navigation/shared-routes'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'
import { haptics } from '@/theme/physics'

type Props = NativeStackScreenProps<SharedDetailParams, 'PublicProfile'>
type PublicProfilSekmesi = 'highlights' | 'stats'

export function PublicProfileScreen({ route }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<SharedDetailParams>>()
  const { username } = route.params
  const q = usePublicProfile(username)
  const foto = useProfilePhoto(q.data?.userId)

  const [sekme, setSekme] = useState<PublicProfilSekmesi>('highlights')
  const [isFollowing, setIsFollowing] = useState(false)

  const followPhysics = usePressPhysics('control')
  const messagePhysics = usePressPhysics('control')

  const toggleFollow = () => {
    haptics.selection()
    setIsFollowing((prev) => !prev)
  }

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
        {/* ── Profil Başlığı ── */}
        <FadeIn>
          <View style={styles.hero}>
            {/* 1:1 TAM DAİRE Avatar + 2px Çerçeve */}
            <View style={styles.avatarBorder}>
              <UserAvatar url={foto.url} name={ad} size={88} />
            </View>

            {/* İsim Barlow Semi Condensed 700 */}
            <Text variant="title" style={styles.name} numberOfLines={2}>
              {ad}
            </Text>
            <Text variant="label" color={colors.textTertiary} style={styles.username}>
              @{p.username}
            </Text>

            {/* Müzikal Kimlik Etiketleri */}
            {p.identityWords.length > 0 ? (
              <View style={styles.identityBadge}>
                <Text
                  variant="body"
                  color={colors.accent}
                  style={styles.identityText}
                  numberOfLines={2}
                >
                  {p.identityWords.join(' · ')}
                </Text>
              </View>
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

            {/* Sayaç Çubuğu: Followers & Following */}
            <View style={styles.countersRow}>
              <View style={styles.counterItem}>
                <Text style={styles.counterNum}>
                  {formatNumber(p.followers + (isFollowing ? 1 : 0))}
                </Text>
                <Text variant="eyebrow" color={colors.textSecondary} style={styles.counterLabel}>
                  Followers
                </Text>
              </View>

              <View style={styles.counterDivider} />

              <View style={styles.counterItem}>
                <Text style={styles.counterNum}>
                  {formatNumber(p.following)}
                </Text>
                <Text variant="eyebrow" color={colors.textSecondary} style={styles.counterLabel}>
                  Following
                </Text>
              </View>
            </View>

            {/* Eylem Butonları: Follow/Unfollow & Message */}
            <View style={styles.actionRow}>
              <Pressable
                onPress={toggleFollow}
                {...followPhysics.handlers}
                style={({ pressed }) => [
                  styles.followBtn,
                  isFollowing && styles.followingBtn,
                  followPhysics.style,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel={isFollowing ? 'Unfollow' : 'Follow'}
              >
                <Ionicons
                  name={isFollowing ? 'checkmark' : 'person-add-outline'}
                  size={16}
                  color={isFollowing ? colors.textPrimary : '#FFFFFF'}
                />
                <Text
                  variant="body"
                  style={[
                    styles.followBtnText,
                    isFollowing && styles.followingBtnText,
                  ]}
                >
                  {isFollowing ? 'Following' : 'Follow'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  haptics.tap()
                  // Mesajlaşma ekranına yönlendir
                  ;(navigation as any).navigate('SocialMain')
                }}
                {...messagePhysics.handlers}
                style={({ pressed }) => [
                  styles.messageBtn,
                  messagePhysics.style,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Message"
              >
                <Ionicons name="chatbubble-ellipses-outline" size={16} color={colors.textPrimary} />
                <Text variant="body" style={styles.messageBtnText}>
                  Message
                </Text>
              </Pressable>
            </View>
          </View>
        </FadeIn>

        {/* ── Sekme Şeridi ── */}
        <FadeIn delay={20}>
          <View style={styles.sekmeSeridi}>
            <SegmentedControl
              options={[
                { value: 'highlights', label: 'Highlights' },
                { value: 'stats', label: 'Stats' },
              ]}
              value={sekme}
              onChange={setSekme}
              label="Public profile tabs"
            />
          </View>
        </FadeIn>

        {/* ══ HIGHLIGHTS ═════════════════════════════════════════════════ */}
        {sekme === 'highlights' && p.topTracks.length === 0 ? (
          <FadeIn delay={30}>
            <View style={styles.bosSekme}>
              <EmptyState
                icon="musical-notes-outline"
                title="Has not shared yet"
                body="Songs will show here as their taste profile matures."
              />
            </View>
          </FadeIn>
        ) : null}

        {sekme === 'highlights' && p.topTracks.length > 0 ? (
          <FadeIn delay={40}>
            <View style={styles.section}>
              <SectionHeader title="What they play most" />
              <View style={styles.mosaicGrid}>
                {p.topTracks.map((t, idx) => (
                  <Pressable
                    key={t.trackId ?? `${t.title}-${idx}`}
                    onPress={
                      t.trackId
                        ? () =>
                            navigation.navigate('TrackDetail', {
                              trackId: t.trackId as string,
                              title: t.title,
                            })
                        : undefined
                    }
                    style={styles.mosaicItem}
                    accessibilityRole="button"
                    accessibilityLabel={`${t.title} by ${t.artist}`}
                  >
                    <View style={styles.mosaicCoverWrap}>
                      <CoverArt
                        title={t.title}
                        subtitle={t.artist}
                        trackId={t.trackId ?? undefined}
                        size={104}
                        radius={radius.md}
                      />
                      <View style={styles.rankBadge}>
                        <Text style={styles.rankBadgeText}>{t.rank}</Text>
                      </View>
                    </View>
                    <Text variant="label" numberOfLines={1} style={styles.mosaicTitle}>
                      {t.title}
                    </Text>
                    <Text variant="eyebrow" color={colors.textSecondary} numberOfLines={1}>
                      {t.artist}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </FadeIn>
        ) : null}

        {/* ══ STATS ══════════════════════════════════════════════════════ */}
        {sekme === 'stats' ? (
          <FadeIn delay={40}>
            <View style={styles.section}>
              <SectionHeader title="Listening Stats" />
              <CinematicCard>
                <View style={styles.statRow}>
                  <StatTile
                    value={formatNumber(p.listeningMinutes1y)}
                    label="Minutes (1 year)"
                    style={styles.tile}
                  />
                  <StatTile
                    value={formatNumber(p.uniqueArtists)}
                    label="Unique Artists"
                    style={styles.tile}
                  />
                </View>
                <View style={[styles.statRow, { marginTop: space[3] }]}>
                  <StatTile
                    value={formatNumber(p.uniqueTracks)}
                    label="Songs played"
                    style={styles.tile}
                  />
                  <StatTile
                    value={formatNumber(p.genres.length)}
                    label="Genres explored"
                    style={styles.tile}
                  />
                </View>
              </CinematicCard>

              {p.genres.length > 0 ? (
                <View style={{ marginTop: space[5] }}>
                  <SectionHeader title="Their genres" />
                  <Card>
                    <Text variant="body" color={colors.textSecondary} style={styles.genreText}>
                      {p.genres.slice(0, 8).map((g) => g.genre).join(' · ')}
                    </Text>
                  </Card>
                </View>
              ) : null}
            </View>
          </FadeIn>
        ) : null}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  content: { gap: space[3], padding: space[4] },
  hero: { alignItems: 'center', marginTop: space[4], paddingHorizontal: space[4] },
  avatarBorder: {
    width: 92,
    height: 92,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.card,
  },
  name: {
    textAlign: 'center',
    marginTop: space[3],
    fontFamily: fontFamily.socialBold,
    fontSize: 22,
    letterSpacing: 0.2,
  },
  username: {
    marginTop: 2,
  },
  identityBadge: {
    marginTop: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: colors.accentSubtle,
  },
  identityText: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
  },
  bio: { textAlign: 'center', marginTop: space[2], paddingHorizontal: space[4] },

  countersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space[5],
    paddingVertical: space[3],
    paddingHorizontal: space[6],
    borderRadius: radius.lg,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    width: '100%',
  },
  counterItem: {
    flex: 1,
    alignItems: 'center',
  },
  counterNum: {
    fontFamily: fontFamily.analytics,
    fontSize: 24,
    color: colors.textPrimary,
    lineHeight: 28,
  },
  counterLabel: {
    marginTop: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  counterDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },

  actionRow: {
    flexDirection: 'row',
    gap: space[3],
    marginTop: space[4],
    width: '100%',
  },
  followBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
  },
  followingBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  followBtnText: {
    fontWeight: '700',
    fontSize: 14,
    color: '#FFFFFF',
  },
  followingBtnText: {
    color: colors.textPrimary,
    fontWeight: '600',
  },
  messageBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
    height: 40,
    borderRadius: radius.md,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  messageBtnText: {
    fontWeight: '600',
    fontSize: 14,
    color: colors.textPrimary,
  },

  sekmeSeridi: {
    marginTop: space[6],
  },
  bosSekme: {
    marginTop: space[8],
  },
  section: {
    marginTop: space[6],
  },

  mosaicGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[3],
    marginTop: space[2],
  },
  mosaicItem: {
    width: 104,
  },
  mosaicCoverWrap: {
    position: 'relative',
    width: 104,
    height: 104,
  },
  rankBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.sm,
  },
  rankBadgeText: {
    fontFamily: fontFamily.analytics,
    fontSize: 11,
    color: colors.textPrimary,
  },
  mosaicTitle: {
    marginTop: space[2],
    fontWeight: '600',
  },

  statRow: { flexDirection: 'row', gap: space[3] },
  tile: { flex: 1 },
  genreText: { lineHeight: 22 },
  pressed: { opacity: 0.72 },
})
