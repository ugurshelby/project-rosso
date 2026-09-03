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
  SegmentedControl,
  SettingRow,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { Carousel, type CarouselItem } from '@/components/ui'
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
 * ## 📑 FAZ PROFİL-REDESIGN — Tab composition + Carousel (2026-08-25)
 *
 * Web'de bu ekran <720px'te üç sekmeye ayrılıyor (Özet · Müzik · İstatistik)
 * ve "en çok dinledikleri" yatay carousel oluyor. Gerekçesi web tarafında
 * *"Endless Stack Problemi"* diye yazılı: mobilde tüm kartları dikey yığmak
 * kullanıcıyı sonsuz bir kaydırmaya mahkûm ediyor.
 *
 * Mobilde AYNI sorun vardı ve çözülmemişti — bu ekran 6 bloğu üst üste
 * diziyordu (kimlik → takip → dinleme → top listeler → hesap → sosyal).
 *
 * ⚠ Bileşen TAŞINMADI, desen UYARLANDI (`feedback_mevcut_bileseni_yeniden_kullan`
 * "X gibi olsun = X'in bileşenlerini kullan" — ama platform sınırında
 * bileşen değil DESEN taşınır):
 *   • Segmented control → mobilde zaten vardı (`SegmentedControl`), yeniden
 *     yazılmadı; web'le aynı iOS dili (kayan pill, kritik sönümlü spring).
 *   • Carousel → webde CSS `scroll-snap`; RN'de karşılığı `ScrollView
 *     horizontal` + `snapToInterval`. Ölçüler webden birebir (104/88/12).
 *
 * Sekme grupları web ile AYNI — iki platformda farklı gruplama, aynı ürünü
 * iki farklı zihin haritasıyla öğretmek olurdu.
 *
 * ⚠ `useStatsPackage` de duruyor: RPC'nin `listening_minutes_1y`'i "son 1 yıl",
 *   paket ise "tüm zamanlar" veriyor (ölçülmüş fark: 279.186 dk vs 35.508 dk,
 *   8 kat). Kendi profilinde tüm zamanlar daha anlamlı — ikisi de gösteriliyor.
 */
/**
 * Sekmeler web ile AYNI — `public-profile-view.tsx` `PROFILE_TABS`.
 * Aynı ürünü iki platformda farklı gruplamak, kullanıcıya iki ayrı zihin
 * haritası öğretmek olurdu.
 */
type ProfilSekmesi = 'ozet' | 'muzik' | 'istatistik'

const PROFIL_SEKMELERI: { value: ProfilSekmesi; label: string }[] = [
  { value: 'ozet', label: 'Overview' },
  { value: 'muzik', label: 'Music' },
  { value: 'istatistik', label: 'Stats' },
]

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const [sekme, setSekme] = React.useState<ProfilSekmesi>('ozet')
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

            {/* ── Sekme şeridi (FAZ PROFİL-REDESIGN, 2026-08-25) ──
                Kimlik HER sekmede görünür — kim olduğun sekmeye bağlı değil.
                Sekmeler yalnız kimliğin ALTINDAKİ içeriği değiştirir. */}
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

            {/* ══ ÖZET ══════════════════════════════════════════════════ */}
            {/* ── Takip sayıları ──
                🪞 Başkasının profilinde vardı, kendi profilinde yoktu.
                Veri yoksa kart GİZLENMEZ, "0" gösterir (tam ayna kuralı). */}
            {sekme === 'ozet' ? (
            <FadeIn delay={30}>
              <View style={styles.tileRow}>
                <StatTile
                  value={formatNumber(a?.followers ?? 0)}
                  label="Followers"
                  style={styles.tile}
                />
                <StatTile
                  value={formatNumber(a?.following ?? 0)}
                  label="Following"
                  style={styles.tile}
                />
              </View>
            </FadeIn>
            ) : null}

            {/* ══ İSTATİSTİK ════════════════════════════════════════════ */}
            {/* ── Dinleme sayıları ── */}
            {/*
              ⚠ Boş sekme YASAK (mobil-design.md §8 · `feedback_yeni_yuzey_denetim_bosluklari`
              "sessiz hata"): sekmeye basıp hiçbir şey görmemek, kullanıcıya
              uygulamanın kırıldığını düşündürür. Veri yoksa NEDEN yok
              söylenir — bu bir hata değil, bir durum.
            */}
            {sekme === 'istatistik' && !s ? (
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

            {sekme === 'istatistik' && s ? (
              <FadeIn delay={60}>
                <View style={styles.tileRow}>
                  <StatTile value={formatHours(s.total_ms)} label="Hours listened" style={styles.tile} />
                  <StatTile
                    value={formatNumber(s.unique_artists)}
                    label="Unique artists"
                    style={styles.tile}
                  />
                </View>
              </FadeIn>
            ) : null}

            {/* ══ MÜZİK ═════════════════════════════════════════════════ */}
            {/* ── Profilinde görünenler ──
                🪞 Başkasının profilinde vardı; kendi profilinde YOKTU. Oysa
                bu, profilin en çok bakılan bölümü — kullanıcı kendi profilinin
                başkalarına nasıl göründüğünü buradan anlıyor.

                ⚠ Dikey listeden YATAY carousel'e geçti (2026-08-25): 5 satır
                ekranın yarısını yiyor ve altındaki her şeyi aşağı itiyordu.
                Web'in <720px'te yaptığının aynısı. */}
            {sekme === 'muzik' && !(a && a.topTracks.length > 0) ? (
              <FadeIn delay={30}>
                <View style={styles.bosSekme}>
                  <EmptyState
                    title="No songs on your profile yet"
                    body="After you connect Spotify, what you play most shows here."
                  />
                </View>
              </FadeIn>
            ) : null}

            {sekme === 'muzik' && a && a.topTracks.length > 0 ? (
              <FadeIn delay={90}>
                <View style={styles.section}>
                  <SectionHeader title="What shows on your profile" />
                  <Carousel
                    accessibilityLabel="Songs you played the most"
                    items={a.topTracks.map(
                      (t, i): CarouselItem => ({
                        key: t.trackId ?? `${t.title}-${i}`,
                        title: t.title,
                        subtitle: t.artist,
                        rank: t.rank,
                        onPress: t.trackId
                          ? () =>
                              navigation.navigate('TrackDetail', {
                                trackId: t.trackId as string,
                                title: t.title,
                              })
                          : undefined,
                      }),
                    )}
                  />
                </View>
              </FadeIn>
            ) : null}

            {/* ── Hesap ──
                Özet sekmesinde: hesap işleri profilin "ana kapısı", müzik
                ya da istatistik bakarken araya girmemeli. */}
            {sekme === 'ozet' ? (
            <FadeIn delay={120}>
              <View style={styles.section}>
                <SectionHeader title="Your account" />
                <Card>
                  <SettingRow
                    icon="settings-outline"
                    title="Settings"
                    subtitle="Account, privacy, and session"
                    onPress={() => navigation.navigate('Settings')}
                  />
                  <Divider />
                  <SettingRow
                    icon="link-outline"
                    title="Data"
                    subtitle="Platform connections and sync"
                    onPress={() => navigation.navigate('Data')}
                  />
                  <Divider />
                  <SettingRow
                    icon="repeat-outline"
                    title="Automations"
                    subtitle="Automatic lists and sync rules"
                    onPress={() => goToCreatePlaylist(navigation)}
                  />
                </Card>
              </View>
            </FadeIn>

            ) : null}

            {/* ── Sosyal ── */}
            {sekme === 'ozet' ? (
            <FadeIn delay={150}>
              <View style={styles.section}>
                <SectionHeader title="Social" />
                <Card>
                  <SettingRow
                    icon="people-outline"
                    title="Discovery and Messages"
                    subtitle="People close to your taste, and your chats"
                    onPress={() => goToSocial(navigation)}
                  />
                </Card>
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
  header: { alignItems: 'center', marginTop: space[4] },
  name: { textAlign: 'center', marginTop: space[4] },
  identity: { textAlign: 'center', marginTop: space[3] },
  bio: { textAlign: 'center', marginTop: space[3], paddingHorizontal: space[4] },

  /* Sekme şeridi kimlikten sonra nefes alsın; web'de de kimlik ile sekme
     arasında belirgin bir boşluk var (`.tabStrip { margin-top: space-6 }`). */
  sekmeSeridi: { marginTop: space[6] },

  /* Boş sekme: şeritten sonra nefes, ortada durur. */
  bosSekme: { marginTop: space[8] },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[6] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },
})
