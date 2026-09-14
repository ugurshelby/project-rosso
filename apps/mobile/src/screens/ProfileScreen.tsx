import React from 'react'
import {
  Pressable,
  RefreshControl,
  Share,
  StyleSheet,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Card,
  CinematicCard,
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
import { CoverArt } from '@/components/cover-art'
import { UserAvatar } from '@/components/user-avatar'
import { useMyProfile } from '@/lib/queries'
import { useStatsPackage } from '@/lib/packages'
import { usePublicProfile } from '@/lib/public-profile'
import { useProfilePhoto } from '@/lib/profile-photos'
import { formatHours, formatNumber } from '@/lib/format'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'
import { goToSocial } from '@/navigation/cross-tab'

/**
 * Profil Ekranı — Sosyal Medya (Instagram / Spotify) Paritesi.
 *
 * Hiyerarşi & Standartlar:
 * 1. Avatar: 1:1 TAM DAİRE (`radius.full`), 88x88px, 2px `rgba(255,255,255,0.1)` çerçeve.
 * 2. İsim: Barlow Semi Condensed 700, `@username`, müzikal bio / kimlik etiketleri.
 * 3. Sayaç Çubuğu: Takipçi ve Takip Edilen sayıları (Bebas Neue rakam + Geist Mono etiket).
 * 4. Eylem Butonları: `Edit Profile` ve `Share Profile` yan yana cam butonlar (%4 basma).
 * 5. Mükerrer Ayarlar Söküldü: Ayarlar yalnız sağ üstteki ⚙ çark ikonundan açılır.
 * 6. Sekmeler: 2'li akışkan `SegmentedControl` — `Highlights` (Müzik Zevki) & `Stats` (İstatistikler).
 */

export type ProfilSekmesi = 'highlights' | 'stats'

export const PROFIL_SEKMELERI: { value: ProfilSekmesi; label: string }[] = [
  { value: 'highlights', label: 'Highlights' },
  { value: 'stats', label: 'Stats' },
]

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const [sekme, setSekme] = React.useState<ProfilSekmesi>('highlights')
  const profile = useMyProfile()
  const stats = useStatsPackage()

  const ayna = usePublicProfile(profile.data?.username ?? null)
  const foto = useProfilePhoto(profile.data?.user_id)

  const editPhysics = usePressPhysics('control')
  const sharePhysics = usePressPhysics('control')

  const onRefresh = () => {
    void profile.refetch()
    void stats.refetch()
    void ayna.refetch()
  }

  const handleShare = async () => {
    try {
      const username = profile.data?.username ?? ''
      await Share.share({
        title: `${profile.data?.display_name ?? 'Rosso'} Profilim`,
        message: `Müzikal kimliğimi Rosso'da keşfet: https://project-rosso.vercel.app/u/${username}`,
      })
    } catch {
      // sessiz yut
    }
  }

  if (profile.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load profile"
          body="Check your connection and try again."
          action="Try again"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const p = profile.data
  const s = stats.data
  const a = ayna.data
  const name = p?.display_name ?? p?.username ?? 'Rosso listener'

  return (
    <Screen>
      {/* ── Üst Bar (Instagram Stili: Geri Tuşu + Başlık + ⚙ Ayarlar) ── */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          {navigation.canGoBack() ? (
            <Pressable
              onPress={() => navigation.goBack()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
            >
              <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
            </Pressable>
          ) : null}
          <Text variant="heading" style={styles.topBarTitle}>
            {p?.username ? `@${p.username}` : 'Profile'}
          </Text>
        </View>

        <Pressable
          onPress={() => navigation.navigate('Settings')}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}
        >
          <Ionicons name="settings-outline" size={22} color={colors.textPrimary} />
        </Pressable>
      </View>

      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={profile.isRefetching || stats.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {profile.isLoading ? (
          <View style={{ gap: space[3] }}>
            <SkeletonCard lines={4} height={200} />
            <SkeletonCard lines={3} height={120} />
          </View>
        ) : (
          <>
            {/* ── Profil Başlığı (Header Layout) ── */}
            <FadeIn>
              <View style={styles.header}>
                {/* 1:1 TAM DAİRE Avatar + 2px çerçeve */}
                <View style={styles.avatarBorder}>
                  <UserAvatar url={foto.url} name={name} size={88} />
                </View>

                {/* İsim Barlow Semi Condensed 700 */}
                <Text variant="title" style={styles.name} numberOfLines={2}>
                  {name}
                </Text>

                {/* @username */}
                {p?.username ? (
                  <Text variant="label" color={colors.textTertiary} style={styles.username}>
                    @{p.username}
                  </Text>
                ) : null}

                {/* Müzikal Bio / İlgi Etiketleri */}
                {a?.identityWords.length ? (
                  <View style={styles.identityBadge}>
                    <Text
                      variant="body"
                      color={colors.accent}
                      style={styles.identityText}
                      numberOfLines={2}
                    >
                      {a.identityWords.join(' · ')}
                    </Text>
                  </View>
                ) : null}

                {p?.bio ? (
                  <Text variant="body" color={colors.textSecondary} style={styles.bio}>
                    {p.bio}
                  </Text>
                ) : null}

                {/* Sayaç Çubuğu: Followers & Following */}
                <View style={styles.countersRow}>
                  <Pressable
                    onPress={() => goToSocial(navigation)}
                    style={styles.counterItem}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatNumber(a?.followers ?? 0)} followers`}
                  >
                    <Text style={styles.counterNum}>
                      {formatNumber(a?.followers ?? 0)}
                    </Text>
                    <Text variant="eyebrow" color={colors.textSecondary} style={styles.counterLabel}>
                      Followers
                    </Text>
                  </Pressable>

                  <View style={styles.counterDivider} />

                  <Pressable
                    onPress={() => goToSocial(navigation)}
                    style={styles.counterItem}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatNumber(a?.following ?? 0)} following`}
                  >
                    <Text style={styles.counterNum}>
                      {formatNumber(a?.following ?? 0)}
                    </Text>
                    <Text variant="eyebrow" color={colors.textSecondary} style={styles.counterLabel}>
                      Following
                    </Text>
                  </Pressable>
                </View>

                {/* Eylem Butonları: Edit Profile & Share Profile */}
                <View style={styles.actionRow}>
                  <Pressable
                    onPress={() => navigation.navigate('Settings')}
                    {...editPhysics.handlers}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      editPhysics.style,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Edit Profile"
                  >
                    <Ionicons name="create-outline" size={16} color={colors.textPrimary} />
                    <Text variant="body" style={styles.actionBtnText}>
                      Edit Profile
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={handleShare}
                    {...sharePhysics.handlers}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      sharePhysics.style,
                      pressed && styles.pressed,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Share Profile"
                  >
                    <Ionicons name="share-outline" size={16} color={colors.textPrimary} />
                    <Text variant="body" style={styles.actionBtnText}>
                      Share Profile
                    </Text>
                  </Pressable>
                </View>
              </View>
            </FadeIn>

            {/* ── Sekme Yapısı (Instagram / Spotify Stili) ── */}
            <FadeIn delay={20}>
              <View style={styles.sekmeSeridi}>
                <SegmentedControl
                  options={PROFIL_SEKMELERI}
                  value={sekme}
                  onChange={setSekme}
                  label="Profile section"
                />
              </View>
            </FadeIn>

            {/* ══ HIGHLIGHTS (Müzik Zevki) ═══════════════════════════════ */}
            {sekme === 'highlights' && !(a && a.topTracks.length > 0) ? (
              <FadeIn delay={30}>
                <View style={styles.bosSekme}>
                  <EmptyState
                    icon="musical-notes-outline"
                    title="No songs on your profile yet"
                    body="After you connect Spotify, what you play most shows here."
                  />
                </View>
              </FadeIn>
            ) : null}

            {sekme === 'highlights' && a && a.topTracks.length > 0 ? (
              <FadeIn delay={40}>
                <View style={styles.section}>
                  <SectionHeader title="Top Highlights" />
                  <View style={styles.mosaicGrid}>
                    {a.topTracks.map((t, idx) => (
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

            {/* ══ STATS (İstatistikler) ══════════════════════════════════ */}
            {sekme === 'stats' && !s ? (
              <FadeIn delay={30}>
                <View style={styles.bosSekme}>
                  <EmptyState
                    icon="stats-chart-outline"
                    title="Stats are being prepared"
                    body="This will fill in as your listening data is processed."
                  />
                </View>
              </FadeIn>
            ) : null}

            {sekme === 'stats' && s ? (
              <FadeIn delay={40}>
                <View style={styles.section}>
                  <SectionHeader title="Listening Stats" />
                  <View style={styles.tileRow}>
                    <StatTile
                      value={formatHours(s.total_ms)}
                      label="Hours listened"
                      style={styles.tile}
                    />
                    <StatTile
                      value={formatNumber(s.unique_artists)}
                      label="Unique artists"
                      style={styles.tile}
                    />
                  </View>

                  <View style={[styles.tileRow, { marginTop: space[3] }]}>
                    <StatTile
                      value={formatNumber(s.unique_tracks)}
                      label="Songs in history"
                      style={styles.tile}
                    />
                    <StatTile
                      value={formatNumber(a?.genres?.length ?? 0)}
                      label="Genres explored"
                      style={styles.tile}
                    />
                  </View>

                  {a?.genres && a.genres.length > 0 ? (
                    <View style={{ marginTop: space[5] }}>
                      <SectionHeader title="Dominant Genres" />
                      <CinematicCard>
                        <View style={styles.genrePills}>
                          {a.genres.slice(0, 8).map((g) => (
                            <View key={g.genre} style={styles.genreChip}>
                              <Text variant="label" color={colors.accent}>
                                {g.genre}
                              </Text>
                            </View>
                          ))}
                        </View>
                      </CinematicCard>
                    </View>
                  ) : null}
                </View>
              </FadeIn>
            ) : null}
          </>
        )}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[5],
    paddingTop: space[3],
    paddingBottom: space[2],
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
  },
  topBarTitle: {
    letterSpacing: 0.3,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  pressed: {
    opacity: 0.7,
  },

  header: {
    alignItems: 'center',
    marginTop: space[3],
    paddingHorizontal: space[4],
  },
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
  bio: {
    textAlign: 'center',
    marginTop: space[2],
    paddingHorizontal: space[4],
  },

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
  actionBtn: {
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
  actionBtnText: {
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

  tileRow: {
    flexDirection: 'row',
    gap: space[3],
  },
  tile: {
    flex: 1,
  },

  genrePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  genreChip: {
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(124, 92, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124, 92, 255, 0.25)',
  },
})
