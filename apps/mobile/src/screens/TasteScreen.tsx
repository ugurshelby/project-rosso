import React from 'react'
import { RefreshControl, StyleSheet, View, ScrollView } from 'react-native'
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
import { CoverArt } from '@/components/cover-art'
// FAZ 14.6: saatlik grafik ORTAK bileşenden — bu ekranın yerel kopyası silindi.
// FAZ FRONTEND-PREMIUM madde 9: Tür DNA satırı da ortak bileşenden.
import { GenreDnaBar, HourlyBarChart } from '@/components/charts'
import {
  CHRONOTYPE_DESCRIPTION,
  CHRONOTYPE_LABEL,
  deriveChronotype,
  usePatternPackage,
  useTastePackage,
} from '@/lib/packages'
import { formatNumber, titleCaseGenre } from '@/lib/format'
import { getGenreColor } from '@/lib/genre-colors'
import { useTopStrips } from '@/lib/packages'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import { getWebBase } from '@/lib/web-base'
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
  const strips = useTopStrips()

  const loading = taste.isLoading || pattern.isLoading || strips.isLoading
  const failed = taste.isError || pattern.isError || strips.isError

  const onRefresh = () => {
    void taste.refetch()
    void pattern.refetch()
    void strips.refetch()
  }

  if (failed) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load Taste"
          body="Check your connection and try again."
          action="Try again"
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
  
  const dominantGenreName = dominant?.genre ?? 'default'
  const vibeCardId = matchVibeCard(null, dominantGenreName)
  const webBase = getWebBase() || 'https://project-rosso.vercel.app'
  const vibeCardUrl = `${webBase}/vibe-cards/${vibeCardId}.webp`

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
          <Text variant="eyebrow">Your musical identity</Text>
          <Text variant="display" style={styles.title}>
            Taste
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
            <PreparingState what="Your Taste" />
          </View>
        ) : (
          <>
            {/* ── Kimlik kartı — kimlik anı, büyük tipografi (§3.5) ── */}
            <FadeIn delay={40}>
              {/* Kimlik kartı — bu sayfanın "kim olduğun" anı. `emphasis`
                  ile zeminden en çok ayrışan yüzey (§19.2). */}
              <CinematicCard emphasis style={styles.identity}>
                <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', borderRadius: radius.xl }]}>
                  <CoverArt
                    url={vibeCardUrl}
                    title="Vibe Card"
                    size={0} // Fill style
                    style={{ width: '100%', height: '100%', opacity: 0.15 }}
                  />
                </View>
                <Text variant="eyebrow">Who you are</Text>
                <Text variant="title" style={styles.identityName}>
                  {chronotype ? CHRONOTYPE_LABEL[chronotype] : 'Listener'}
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
                      You play {titleCaseGenre(dominant.genre)} most
                    </Text>
                  </View>
                ) : null}
              </CinematicCard>
            </FadeIn>

            {/* ── Özet metrikler (2 kart — 3 eşit kart yasağı) ── */}
            <FadeIn delay={80}>
              <View style={styles.tileRow}>
                <StatTile value={formatNumber(genres.length)} label="Unique genres" style={styles.tile} />
                <StatTile
                  value={formatNumber(genreTotal)}
                  label="Total plays"
                  style={styles.tile}
                />
              </View>
            </FadeIn>

            {/* ── Tür DNA'sı (§3.6) ── */}
            <FadeIn delay={120}>
              <View style={styles.section}>
                <SectionHeader title="Your genre DNA" />
                <Card>
                  {topGenres.map((g, i) => {
                    const share = genreTotal > 0 ? Number(g.play_count) / genreTotal : 0
                    return (
                      <View key={g.genre} style={i > 0 ? styles.genreRowSpaced : undefined}>
                        <GenreDnaBar
                          label={titleCaseGenre(g.genre)}
                          share={share}
                          color={getGenreColor(g.genre)}
                        />
                      </View>
                    )
                  })}
                </Card>
              </View>
            </FadeIn>

            {/* ── Right Now (now) ve Constants (evergreen) Şeritleri ── */}
            {strips.data?.now && strips.data.now.length > 0 ? (
              <FadeIn delay={140}>
                <View style={styles.section}>
                  <SectionHeader title="Right Now" />
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.stripScroll}
                  >
                    {strips.data.now.map((track) => (
                      <View key={track.track_id} style={styles.stripItem}>
                        <CoverArt
                          title={track.title}
                          subtitle={track.artist}
                          trackId={track.track_id}
                          size={112}
                          radius={radius.md}
                        />
                        <Text variant="label" numberOfLines={1} style={styles.stripTitle}>
                          {track.title}
                        </Text>
                        <Text variant="eyebrow" color={colors.textSecondary} numberOfLines={1}>
                          {track.artist}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              </FadeIn>
            ) : null}

            {strips.data?.evergreen && strips.data.evergreen.length > 0 ? (
              <FadeIn delay={150}>
                <View style={styles.section}>
                  <SectionHeader title="Constants" />
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.stripScroll}
                  >
                    {strips.data.evergreen.map((track) => (
                      <View key={track.track_id} style={styles.stripItem}>
                        <CoverArt
                          title={track.title}
                          subtitle={track.artist}
                          trackId={track.track_id}
                          size={112}
                          radius={radius.md}
                        />
                        <Text variant="label" numberOfLines={1} style={styles.stripTitle}>
                          {track.title}
                        </Text>
                        <Text variant="eyebrow" color={colors.textSecondary} numberOfLines={1}>
                          {track.artist}
                        </Text>
                      </View>
                    ))}
                  </ScrollView>
                </View>
              </FadeIn>
            ) : null}

            {/* ── Saatlik ritim (kronotip ısı çubuğu) ── */}
            {hourly.length > 0 ? (
              <FadeIn delay={160}>
                <View style={styles.section}>
                  <SectionHeader title="Hour of day" />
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
                accessibilityLabel="Open your year-by-year Journey"
                accessibilityHint="Each year’s dominant genre, discovery rate, and volume"
              >
                <View style={styles.linkInner}>
                  <View style={styles.linkIcon}>
                    <Ionicons name="trail-sign-outline" size={20} color={colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="body">Your Journey, year by year</Text>
                    <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      Each year’s genre, discovery, and volume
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
                accessibilityLabel="Open the full Journey"
                accessibilityHint="One long scene — the years, the break, and today"
              >
                <View style={styles.linkInner}>
                  <View style={styles.linkIcon}>
                    <Ionicons name="map-outline" size={20} color={colors.accent} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text variant="body">Full Journey</Text>
                    <Text variant="label" color={colors.textTertiary} style={{ marginTop: 2 }}>
                      Journey — one long story scene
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
  stripScroll: { gap: space[3], paddingRight: space[5] },
  stripItem: { width: 112 },
  stripTitle: { marginTop: space[2], marginBottom: 2 },

  genreRowSpaced: { marginTop: space[4] },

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
