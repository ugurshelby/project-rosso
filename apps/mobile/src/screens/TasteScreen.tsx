import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Card,
  CinematicCard,
  EmptyState,
  FadeIn,
  PressableCard,
  PreparingState,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
// FAZ 14.6: saatlik grafik ORTAK bileşenden — bu ekranın yerel kopyası silindi.
import { HourlyBarChart } from '@/components/charts'
import {
  CHRONOTYPE_DESCRIPTION,
  CHRONOTYPE_LABEL,
  deriveChronotype,
  usePatternPackage,
  useTastePackage,
} from '@/lib/packages'
import { formatNumber, formatPercentValue, titleCaseGenre } from '@/lib/format'
import { getGenreColor } from '@/lib/genre-colors'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, space } from '@/theme/tokens'
import { goToJourneyImmersive, goToJourneyYears } from '@/navigation/cross-tab'

/**
 * Zevkin — müzik kimliği. Web `/taste` karşılığı.
 *
 * Üç blok: kimlik kartı (kronotip + baskın tür) · tür DNA'sı · saatlik ritim.
 * Veri: `user_taste_pkg` + `user_pattern_pkg` (hazır paket, UI hesaplamaz).
 */
export function TasteScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const taste = useTastePackage()
  const pattern = usePatternPackage()

  const loading = taste.isLoading || pattern.isLoading
  const failed = taste.isError || pattern.isError

  const onRefresh = () => {
    void taste.refetch()
    void pattern.refetch()
  }

  if (failed) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Zevkin yüklenemedi"
          body="Bağlantını kontrol edip tekrar dene."
          action="Tekrar dene"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const t = taste.data
  const genres = t?.genres ?? []
  const hourly = t?.hourly ?? []
  const chronotype = deriveChronotype(hourly)
  const dominant = genres[0]
  const genreTotal = genres.reduce((sum, g) => sum + Number(g.play_count), 0)
  const topGenres = genres.slice(0, 8)
  // ⚠ FAZ 15.3: `pattern.data.platforms` ARTIK OKUNMUYOR — "Nereden
  //   dinliyorsun" kartı kaldırıldı. `pattern` hâlâ `hourly` için gerekli.

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={taste.isRefetching || pattern.isRefetching}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <FadeIn>
          <Text variant="eyebrow">Müzik kimliğin</Text>
          <Text variant="display" style={styles.title}>
            Zevkin
          </Text>
        </FadeIn>

        {loading ? (
          <View style={{ marginTop: space[6], gap: space[3] }}>
            <SkeletonCard lines={4} height={180} />
            <SkeletonCard lines={6} height={260} />
            <SkeletonCard lines={4} height={200} />
          </View>
        ) : !t || genres.length === 0 ? (
          <View style={styles.preparingWrap}>
            <PreparingState what="Zevk profilin" />
          </View>
        ) : (
          <>
            {/* ── Kimlik kartı — kimlik anı, büyük tipografi (§3.5) ── */}
            <FadeIn delay={40}>
              {/* Kimlik kartı — bu sayfanın "kim olduğun" anı. `emphasis`
                  ile zeminden en çok ayrışan yüzey (§19.2). */}
              <CinematicCard emphasis style={styles.identity}>
                <Text variant="eyebrow">Sen kimsin</Text>
                <Text variant="title" style={styles.identityName}>
                  {chronotype ? CHRONOTYPE_LABEL[chronotype] : 'Dinleyici'}
                </Text>
                {chronotype ? (
                  <Text variant="body" color={colors.textSecondary} style={{ marginTop: space[2] }}>
                    {CHRONOTYPE_DESCRIPTION[chronotype]}
                  </Text>
                ) : null}
                {dominant ? (
                  <View style={styles.dominantRow}>
                    <View
                      style={[
                        styles.dominantDot,
                        { backgroundColor: getGenreColor(dominant.genre) },
                      ]}
                    />
                    <Text variant="label" color={colors.textSecondary}>
                      En çok {titleCaseGenre(dominant.genre)} dinliyorsun
                    </Text>
                  </View>
                ) : null}
              </CinematicCard>
            </FadeIn>

            {/* ── Özet metrikler (2 kart — 3 eşit kart yasağı) ── */}
            <FadeIn delay={80}>
              <View style={styles.tileRow}>
                <StatTile value={formatNumber(genres.length)} label="Farklı tür" style={styles.tile} />
                <StatTile
                  value={formatNumber(genreTotal)}
                  label="Toplam çalma"
                  style={styles.tile}
                />
              </View>
            </FadeIn>

            {/* ── Tür DNA'sı (§3.6) ── */}
            <FadeIn delay={120}>
              <View style={styles.section}>
                <SectionHeader title="Tür DNA'n" />
                <Card>
                  {topGenres.map((g, i) => {
                    const share = genreTotal > 0 ? Number(g.play_count) / genreTotal : 0
                    return (
                      <View key={g.genre} style={i > 0 ? styles.genreRowSpaced : undefined}>
                        <View style={styles.genreHead}>
                          <Text variant="body" numberOfLines={1} style={{ flex: 1 }}>
                            {titleCaseGenre(g.genre)}
                          </Text>
                          {/* Yüzde: mono + tabular, accent DEĞİL (§3.1) */}
                          <Text variant="num" style={styles.genrePct}>
                            {formatPercentValue(share * 100)}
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

            {/* ── Saatlik ritim (kronotip ısı çubuğu) ── */}
            {hourly.length > 0 ? (
              <FadeIn delay={160}>
                <View style={styles.section}>
                  <SectionHeader title="Günün hangi saatinde" />
                  <Card>
                    {/*
                      🔴 FAZ 14.6 — ORTAK BİLEŞEN (§19.5).
                      Bu ekran kendi `HourlyChart`'ını yazmıştı; Ana Sayfa
                      "Dinleme Dağılımı" ise `HourlyBarChart` kullanıyordu.
                      Aynı grafiğin iki ayrı implementasyonu zamanla
                      birbirinden kopar — yerel kopya silindi.

                      Kazanç sadece tekillik değil: ortak bileşen zirve saati
                      accent'le işaretliyor ve çubuklara erişilebilirlik
                      etiketi veriyordu; yerel kopyada ikisi de yoktu.
                    */}
                    <HourlyBarChart
                      data={hourly.map((h) => ({
                        hour: Number(h.hour),
                        play_count: Number(h.play_count) || 0,
                      }))}
                    />
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {/*
              🔴 FAZ 15.3 — "Nereden dinliyorsun · Spotify %100" kartı
                 KALDIRILDI (Efendim'in kararı).

              Gerekçe: tek platform bağlıyken bu kart hiçbir bilgi taşımıyor.
              "%100 Spotify" cümlesi kullanıcının zaten bildiği şeyi tekrar
              ediyor ve ekranda yer kaplıyordu.

              ⚠ Boşluk DOLDURULMADI — Efendim açıkça öyle dedi. İkinci bir
                platform desteği geldiğinde kart geri gelir; o zamana kadar
                `usePatternPackage().platforms` verisi duruyor, yalnız bu
                yüzeyde çizilmiyor.
            */}

            {/* ── Yıl yıl yolculuk (veri özeti) ── */}
            <FadeIn delay={240}>
              <PressableCard
                style={styles.linkCard}
                onPress={() => goToJourneyYears(navigation)}
                accessibilityLabel="Yıl yıl yolculuğunu aç"
                accessibilityHint="Her yılın baskın türü, keşif oranı ve hacmi"
              >
                <View style={styles.linkInner}>
                  <View style={styles.linkIcon}>
                    <Ionicons name="trail-sign-outline" size={20} color={colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="body">Yıl Yıl Yolculuğun</Text>
                    <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      Her yılın türü, keşfi ve hacmi
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
                </View>
              </PressableCard>
            </FadeIn>

            {/* ── Tam immersive journey (web /journey) ── */}
            <FadeIn delay={280}>
              <PressableCard
                style={styles.linkCard}
                onPress={() => goToJourneyImmersive(navigation)}
                accessibilityLabel="Tam yolculuğu aç"
                accessibilityHint="Tek uzun sahne — yıllar, kırılma ve bugün"
              >
                <View style={styles.linkInner}>
                  <View style={styles.linkIcon}>
                    <Ionicons name="map-outline" size={20} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="body">Tam Yolculuk</Text>
                    <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      Journey — tek uzun anlatı sahnesi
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
 * 24 saatlik dinleme ritmi — tek renkli çubuk grafik.
 *
 * §3.6: tek renkli grafikler mor YOĞUNLUK RAMPASINI kullanır (kategori
 * renklerini değil). Yoğunluk = o saatteki payın en yoğun saate oranı.
 *
 * ⚠ `height` yüzdesi statik hesaplanır, animasyon YOK (§8: layout animasyonu
 * 60fps'i öldürür).
 */
const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  preparingWrap: { minHeight: 360 },

  identity: { marginTop: space[6] },
  identityName: { marginTop: space[2], fontSize: 30, lineHeight: 36 },
  dominantRow: { flexDirection: 'row', alignItems: 'center', gap: space[2], marginTop: space[4] },
  dominantDot: { width: 8, height: 8, borderRadius: 4 },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },

  genreRowSpaced: { marginTop: space[4] },
  genreHead: { flexDirection: 'row', alignItems: 'baseline', gap: space[3] },
  genrePct: { fontSize: 14, color: colors.textSecondary },
  genreTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.surfaceHi,
    overflow: 'hidden',
    marginTop: space[2],
  },
  genreFill: { height: '100%', borderRadius: 3 },

  chart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 96,
    gap: 2,
  },
  bar: { flex: 1, borderRadius: 2, minWidth: 3 },
  chartAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space[2],
  },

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
