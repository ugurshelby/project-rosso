import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Card,
  Divider,
  EmptyState,
  FadeIn,
  Screen,
  ScreenScroll,
  SectionHeader,
  SettingRow,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { useMyProfile } from '@/lib/queries'
import { useStatsPackage } from '@/lib/packages'
import { formatHours, formatNumber } from '@/lib/format'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, space } from '@/theme/tokens'
import { goToCreatePlaylist, goToSocial } from '@/navigation/cross-tab'

/**
 * Profil — web `/profile` karşılığı + hesap işlerinin giriş kapısı.
 *
 * Instagram profil mantığı (design.md §1): kimlik üstte, sayılar altında,
 * altında da hesap bağlantıları. Ayarlar/Veri/Otomasyonlar buradan push
 * edilir (§5: 6. sekme YASAK).
 */
export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const profile = useMyProfile()
  const stats = useStatsPackage()

  const onRefresh = () => {
    void profile.refetch()
    void stats.refetch()
  }

  if (profile.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Profil yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const p = profile.data
  const s = stats.data
  const name = p?.display_name ?? p?.username ?? 'Rosso Dinleyicisi'
  const initial = name.trim().charAt(0).toLocaleUpperCase('tr-TR') || 'R'

  return (
    <Screen>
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
            {/* ── Kimlik ── */}
            <FadeIn>
              <View style={styles.header}>
                <View style={styles.avatar}>
                  <Text variant="title" color={colors.textSecondary} style={styles.avatarInitial}>
                    {initial}
                  </Text>
                </View>
                <Text variant="title" style={styles.name} numberOfLines={2}>
                  {name}
                </Text>
                {p?.username ? (
                  <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
                    @{p.username}
                  </Text>
                ) : null}
                {p?.bio ? (
                  <Text variant="body" color={colors.textSecondary} style={styles.bio}>
                    {p.bio}
                  </Text>
                ) : null}
              </View>
            </FadeIn>

            {/* ── Sayılar (2 kart — 3 eşit kart yasağı, §5) ── */}
            {s ? (
              <FadeIn delay={40}>
                <View style={styles.tileRow}>
                  <StatTile value={formatHours(s.total_ms)} label="Saat dinleme" style={styles.tile} />
                  <StatTile
                    value={formatNumber(s.unique_artists)}
                    label="Farklı sanatçı"
                    style={styles.tile}
                  />
                </View>
              </FadeIn>
            ) : null}

            {/* ── Hesap ── */}
            <FadeIn delay={80}>
              <View style={styles.section}>
                <SectionHeader title="Hesabın" />
                <Card>
                  <SettingRow
                    icon="settings-outline"
                    title="Ayarlar"
                    subtitle="Hesap, gizlilik ve oturum"
                    onPress={() => navigation.navigate('Settings')}
                  />
                  <Divider />
                  <SettingRow
                    icon="link-outline"
                    title="Veri"
                    subtitle="Platform bağlantıları ve eşitleme"
                    onPress={() => navigation.navigate('Data')}
                  />
                  <Divider />
                  <SettingRow
                    icon="repeat-outline"
                    title="Otomasyonlar"
                    subtitle="Otomatik listeler ve eşitleme kuralları"
                    onPress={() => goToCreatePlaylist(navigation)}
                  />
                </Card>
              </View>
            </FadeIn>

            {/* ── Sosyal (bu turda ikincil, ama erişilebilir) ── */}
            <FadeIn delay={120}>
              <View style={styles.section}>
                <SectionHeader title="Sosyal" />
                <Card>
                  <SettingRow
                    icon="people-outline"
                    title="Keşif ve Mesajlar"
                    subtitle="Zevkine yakın kişiler ve sohbetlerin"
                    onPress={() => goToSocial(navigation)}
                  />
                </Card>
              </View>
            </FadeIn>
          </>
        )}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', marginTop: space[4] },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: radius.full,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space[4],
  },
  avatarInitial: { fontSize: 34 },
  name: { textAlign: 'center' },
  bio: { textAlign: 'center', marginTop: space[3], paddingHorizontal: space[4] },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[6] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },
})
