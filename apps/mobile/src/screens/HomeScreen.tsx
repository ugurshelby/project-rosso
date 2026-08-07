import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Card,
  Divider,
  EmptyState,
  FadeIn,
  ListRow,
  PressableCard,
  PreparingState,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  SkeletonList,
  StatTile,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { useStatsPackage, usePeriodPackage } from '@/lib/packages'
import { useMyProfile } from '@/lib/queries'
import { formatHours, formatNumber, titleCaseGenre } from '@/lib/format'
import { getGenreColor } from '@/lib/genre-colors'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, space } from '@/theme/tokens'
import { goToHistory } from '@/navigation/cross-tab'

/**
 * Ana Sayfa — mobilin kapağı. Web `/dashboard` karşılığı.
 *
 * Tasarım: Bento (§2, %20) — boyut = önem (dashboard §5). Hero kart tüm
 * genişliği alır, altındaki üç metrik ASİMETRİK dizilir (§5: "3 eşit kart yan
 * yana YASAK" — bu yüzden 2+1 düzeni).
 *
 * Veri: `user_stats_pkg` + `user_period_pkg` — hazır paket, UI hesaplamaz.
 * Paket yoksa `PreparingState` (§12.4-A: canlı hesaba DÜŞMEZ).
 */
export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const stats = useStatsPackage()
  const period = usePeriodPackage()
  const profile = useMyProfile()

  const loading = stats.isLoading || period.isLoading
  const failed = stats.isError || period.isError

  const onRefresh = () => {
    void stats.refetch()
    void period.refetch()
    void profile.refetch()
  }

  const name = profile.data?.display_name ?? profile.data?.username ?? 'Dinleyici'
  const greeting = getGreeting()

  if (failed) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Veriler yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const s = stats.data
  const p = period.data
  const topGenres = (s?.genres ?? []).slice(0, 5)
  const topTracks = (p?.top_tracks ?? []).slice(0, 5)
  const topArtists = (p?.top_artists ?? []).slice(0, 5)
  const genreTotal = topGenres.reduce((sum, g) => sum + Number(g.play_count), 0)

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={stats.isRefetching || period.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        {/* ── Selamlama ── */}
        <FadeIn>
          <Text variant="eyebrow">{greeting}</Text>
          <Text variant="display" style={styles.name} numberOfLines={2}>
            {name}
          </Text>
        </FadeIn>

        {loading ? (
          <View style={{ marginTop: space[6], gap: space[3] }}>
            <SkeletonCard lines={4} height={168} />
            <View style={styles.tileRow}>
              <SkeletonCard lines={2} height={96} />
              <SkeletonCard lines={2} height={96} />
            </View>
            <SkeletonList rows={4} />
          </View>
        ) : !s ? (
          <View style={styles.preparingWrap}>
            <PreparingState what="Müzik kimliğin" />
          </View>
        ) : (
          <>
            {/* ── Hero: toplam dinleme (Bento'nun büyük kutusu) ── */}
            <FadeIn delay={40}>
              <Card style={styles.hero}>
                <Text variant="eyebrow">Tüm zamanlar</Text>
                <View style={styles.heroValueRow}>
                  <Text variant="num" style={styles.heroValue}>
                    {formatHours(s.total_ms)}
                  </Text>
                  <Text variant="label" color={colors.textSecondary} style={styles.heroUnit}>
                    saat
                  </Text>
                </View>
                <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[2] }}>
                  Son bir yılda {formatHours(s.total_ms_1y)} saat dinledin.
                </Text>
              </Card>
            </FadeIn>

            {/* ── İkincil metrikler: 2 kart (3 EŞİT kart yasağı, §5) ── */}
            <FadeIn delay={80}>
              <View style={styles.tileRow}>
                <StatTile
                  value={formatNumber(s.unique_tracks)}
                  label="Farklı şarkı"
                  style={styles.tile}
                />
                <StatTile
                  value={formatNumber(s.unique_artists)}
                  label="Farklı sanatçı"
                  style={styles.tile}
                />
              </View>
            </FadeIn>

            {/* ── Tür DNA'sı (§3.6: kategori renkleri YALNIZ veri görselinde) ── */}
            {topGenres.length > 0 && genreTotal > 0 ? (
              <FadeIn delay={120}>
                <View style={styles.section}>
                  <SectionHeader title="Türlerin" />
                  <Card>
                    {topGenres.map((g, i) => {
                      const share = Number(g.play_count) / genreTotal
                      return (
                        <View key={g.genre} style={i > 0 ? styles.genreRowSpaced : undefined}>
                          <View style={styles.genreHead}>
                            <Text variant="body" numberOfLines={1} style={{ flex: 1 }}>
                              {titleCaseGenre(g.genre)}
                            </Text>
                            <Text variant="num" style={styles.genreValue}>
                              {formatNumber(g.play_count)}
                            </Text>
                          </View>
                          <View style={styles.genreTrack}>
                            <View
                              style={[
                                styles.genreFill,
                                { width: `${share * 100}%`, backgroundColor: getGenreColor(g.genre) },
                              ]}
                            />
                          </View>
                        </View>
                      )
                    })}
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {/* ── En çok dinlediklerin ── */}
            {topTracks.length > 0 ? (
              <FadeIn delay={160}>
                <View style={styles.section}>
                  <SectionHeader
                    title="En çok dinlediğin şarkılar"
                    action="Tümü"
                    onAction={() => goToHistory(navigation)}
                  />
                  <Card>
                    {topTracks.map((t, i) => (
                      <React.Fragment key={t.track_id ?? `${t.title}-${i}`}>
                        {i > 0 ? <Divider /> : null}
                        <ListRow
                          index={i + 1}
                          leading={
                            // Kapak paketten gelir (0214) — yoksa §3.7 gradyan.
                            <CoverArt
                              url={t.image_url}
                              title={t.title}
                              subtitle={t.artist_name}
                              size={44}
                            />
                          }
                          title={t.title}
                          subtitle={t.artist_name}
                          value={formatNumber(t.play_count)}
                          valueHint="çalma"
                        />
                      </React.Fragment>
                    ))}
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {topArtists.length > 0 ? (
              <FadeIn delay={200}>
                <View style={styles.section}>
                  <SectionHeader
                    title="En çok dinlediğin sanatçılar"
                    action="Tümü"
                    onAction={() => goToHistory(navigation)}
                  />
                  <Card>
                    {topArtists.map((a, i) => (
                      <React.Fragment key={`${a.artist_name}-${i}`}>
                        {i > 0 ? <Divider /> : null}
                        <ListRow
                          index={i + 1}
                          leading={
                            <CoverArt
                              url={a.image_url}
                              title={a.artist_name}
                              size={44}
                              radius={radius.full}
                            />
                          }
                          title={a.artist_name}
                          value={formatNumber(a.play_count)}
                          valueHint="çalma"
                        />
                      </React.Fragment>
                    ))}
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {/* ── Dinleme Geçmişi'ne giriş (başparmak bölgesinde, §5) ── */}
            <FadeIn delay={240}>
              <PressableCard
                style={styles.linkCard}
                onPress={() => goToHistory(navigation)}
                accessibilityLabel="Dinleme Geçmişi'ni aç"
                accessibilityHint="Şarkı, sanatçı ve albüm listelerini dönem seçerek incele"
              >
                <View style={styles.linkInner}>
                  <View style={styles.linkIcon}>
                    <Ionicons name="time-outline" size={20} color={colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="body">Dinleme Geçmişi</Text>
                    <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      Şarkı · sanatçı · albüm, dönem seçerek
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </View>
              </PressableCard>
            </FadeIn>
          </>
        )}
      </ScreenScroll>
    </Screen>
  )
}

/**
 * Günün saatine göre selamlama.
 *
 * ⚠ Web'de bu hesap sunucuda yapılıp Europe/Istanbul'a sabitleniyor (sunucu
 * UTC'de koşuyor). Mobilde cihazın KENDİ saati zaten kullanıcının bulunduğu
 * dilimde — sabitlemek, yurt dışındaki kullanıcıya yanlış selam verirdi.
 */
function getGreeting(): string {
  const h = new Date().getHours()
  if (h < 6) return 'İyi geceler'
  if (h < 12) return 'Günaydın'
  if (h < 18) return 'İyi günler'
  return 'İyi akşamlar'
}

const styles = StyleSheet.create({
  name: { marginTop: space[1] },
  preparingWrap: { minHeight: 360 },

  hero: { marginTop: space[6] },
  heroValueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: space[2] },
  /** Kimlik anı — büyük sayı (§3.5: display yalnız kimlik anlarında). */
  heroValue: { fontSize: 52, lineHeight: 58 },
  heroUnit: { marginLeft: space[2] },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },

  genreRowSpaced: { marginTop: space[4] },
  genreHead: { flexDirection: 'row', alignItems: 'baseline', gap: space[3] },
  genreValue: { fontSize: 14, color: colors.textSecondary },
  genreTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceHi,
    overflow: 'hidden',
    marginTop: space[2],
  },
  genreFill: { height: '100%', borderRadius: 3 },

  linkCard: { marginTop: space[8] },
  linkInner: { flexDirection: 'row', alignItems: 'center', gap: space[3], minHeight: 44 },
  linkIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
