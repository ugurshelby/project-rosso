import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  Card,
  CinematicCard,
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
import { CatalogRow, CatalogRowStatic } from '@/components/catalog'
import { UserAvatar } from '@/components/user-avatar'
import { useMyProfile } from '@/lib/queries'
import { useStatsPackage } from '@/lib/packages'
import { usePublicProfile } from '@/lib/public-profile'
import { useProfilePhoto } from '@/lib/profile-photos'
import { formatHours, formatNumber } from '@/lib/format'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, space } from '@/theme/tokens'
import { goToCreatePlaylist, goToSocial } from '@/navigation/cross-tab'

/**
 * Profil — web `/profile` karşılığı + hesap işlerinin giriş kapısı.
 *
 * ## 🪞 FAZ 15.10 — TAM AYNA (web paritesi)
 *
 * 🔴 Ölçüldü (2026-08-09): web `/profile` sayfası kendi profilini
 *    **`PublicProfileView` ile, `isSelf=true`** olarak çiziyor — yani kendi
 *    profil ile başkasının profili **AYNI bileşen**. Yorumu açık:
 *    *"tek kaynak public-profile-view (kendi + başkası aynı zenginlik)."*
 *
 *    Mobilde iki ekran birbirinden **sessizce ayrışmıştı**:
 *
 *    | | `PublicProfile` | `Profile` (bu ekran, eski hâli) |
 *    | --- | --- | --- |
 *    | Avatar | `UserAvatar` (foto destekli) | **elle yazılmış baş harf kutusu** |
 *    | Takipçi/takip | ✅ | ❌ yok |
 *    | Kimlik kelimeleri | ✅ | ❌ yok |
 *    | En çok dinledikleri | ✅ | ❌ yok |
 *
 *    Hafızadaki kural bunu zaten söylüyordu: *"Profil sayfası TEK şablon;
 *    sahiplik yalnız DÜZENLEME yetkisidir."* Bu ekran o kuralı çiğniyordu.
 *
 * **Çözüm:** kimlik + istatistik + top listeler artık `usePublicProfile` ile
 * **aynı kaynaktan** geliyor. Ekranlar birleştirilmedi çünkü buranın ek işi
 * var (Ayarlar/Veri/Otomasyonlar girişleri) — ama **veri şablonu tek**.
 *
 * ⚠ `useStatsPackage` de duruyor: RPC'nin `listening_minutes_1y`'i "son 1 yıl",
 *   paket ise "tüm zamanlar" veriyor (ölçülmüş fark: 279.186 dk vs 35.508 dk,
 *   8 kat). Kendi profilinde tüm zamanlar daha anlamlı — ikisi de gösteriliyor.
 */
export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const profile = useMyProfile()
  const stats = useStatsPackage()

  // 🪞 Tam ayna: başkasının profilini besleyen sorgunun AYNISI.
  const ayna = usePublicProfile(profile.data?.username ?? null)
  const foto = useProfilePhoto(profile.data?.user_id)

  const onRefresh = () => {
    void profile.refetch()
    void stats.refetch()
    void ayna.refetch()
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
  const a = ayna.data
  const name = p?.display_name ?? p?.username ?? 'Rosso Dinleyicisi'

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
                {/* 🪞 `UserAvatar` — elle yazılmış baş harf kutusu değil.
                    Eski kod kendi versiyonunu yazmıştı ve fotoğrafı hiç
                    göstermiyordu ("X gibi olsun = X'in bileşenini kullan"). */}
                <UserAvatar url={foto.url} name={name} size={88} />
                <Text variant="title" style={styles.name} numberOfLines={2}>
                  {name}
                </Text>
                {p?.username ? (
                  <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
                    @{p.username}
                  </Text>
                ) : null}

                {/* Kimlik kelimeleri — başkasının profilinde vardı, burada yoktu. */}
                {a?.identityWords.length ? (
                  <Text
                    variant="body"
                    color={colors.accent}
                    style={styles.identity}
                    numberOfLines={2}
                  >
                    {a.identityWords.join(' · ')}
                  </Text>
                ) : null}

                {p?.bio ? (
                  <Text variant="body" color={colors.textSecondary} style={styles.bio}>
                    {p.bio}
                  </Text>
                ) : null}
              </View>
            </FadeIn>

            {/* ── Takip sayıları ──
                🪞 Başkasının profilinde vardı, kendi profilinde yoktu.
                Veri yoksa kart GİZLENMEZ, "0" gösterir (tam ayna kuralı). */}
            <FadeIn delay={30}>
              <View style={styles.tileRow}>
                <StatTile
                  value={formatNumber(a?.followers ?? 0)}
                  label="Takipçi"
                  style={styles.tile}
                />
                <StatTile
                  value={formatNumber(a?.following ?? 0)}
                  label="Takip"
                  style={styles.tile}
                />
              </View>
            </FadeIn>

            {/* ── Dinleme sayıları ── */}
            {s ? (
              <FadeIn delay={60}>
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

            {/* ── En çok dinledikleri ──
                🪞 Başkasının profilinde vardı; kendi profilinde YOKTU. Oysa
                bu, profilin en çok bakılan bölümü — kullanıcı kendi profilinin
                başkalarına nasıl göründüğünü buradan anlıyor. */}
            {a && a.topTracks.length > 0 ? (
              <FadeIn delay={90}>
                <View style={styles.section}>
                  <SectionHeader title="Profilinde görünenler" />
                  <CinematicCard>
                    {a.topTracks.map((t, i) => (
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
                          <CatalogRowStatic index={t.rank} title={t.title} subtitle={t.artist} />
                        )}
                      </React.Fragment>
                    ))}
                  </CinematicCard>
                </View>
              </FadeIn>
            ) : null}

            {/* ── Hesap ── */}
            <FadeIn delay={120}>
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

            {/* ── Sosyal ── */}
            <FadeIn delay={150}>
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
  name: { textAlign: 'center', marginTop: space[4] },
  identity: { textAlign: 'center', marginTop: space[3] },
  bio: { textAlign: 'center', marginTop: space[3], paddingHorizontal: space[4] },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[6] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },
})
