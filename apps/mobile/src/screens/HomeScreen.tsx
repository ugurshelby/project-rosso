import React, { useMemo } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  BentoRow,
  Card,
  Divider,
  EmptyState,
  FadeIn,
  FreshnessBar,
  PeriodSelector,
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
import { HourlyBarChart, PeakRow } from '@/components/charts'
import { CoverArt } from '@/components/cover-art'
import { TopBar } from '@/components/nav'
import { useStatsPackage, usePeriodPackage, usePatternPackage } from '@/lib/packages'
import { useMyProfile, useRecaps } from '@/lib/queries'
import { useRecentPlays } from '@/lib/catalog'
import { usePlatformConnections } from '@/lib/library'
import { findPeakHour, peakRangeLabel } from '@/lib/chart-scale'
import { formatHours, formatNumber, formatRelativeTime } from '@/lib/format'

import { ALL_PERIODS, type Period } from '@/lib/period'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, space } from '@/theme/tokens'
import { goToHistory, goToRecap } from '@/navigation/cross-tab'

/**
 * Ana Sayfa — mobilin kapağı. Web `/dashboard` karşılığı.
 *
 * ## Bölüm sırası (Efendim kararı, 2026-08-07 — web ile BİREBİR aynı)
 *
 * | # | Bölüm | Kaynak |
 * |---|---|---|
 * | 1 | Genel Bakış + selamlama | `useMyProfile` |
 * | 2 | FreshnessBar | `usePlatformConnections` |
 * | 3 | StatBar — **4 metrik** | `useStatsPackage` |
 * | 4 | Son Dinlenenler | `useRecentPlays` |
 * | 5 | Recaplerin | `useRecaps` |
 * | 6 | Dinlemelerim + **dönem seçici** | `usePeriodPackage` |
 * | 7 | Dinleme Dağılımı (24 saat) | `usePatternPackage` |
 * | 8 | Taste CTA | navigasyon |
 *
 * ⚠ **Kaldırılanlar** (Efendim: *"web neyse mobil o"*): Türler ·
 *   En çok dinlediğin şarkılar · En çok dinlediğin sanatçılar. Bunlar
 *   web'de `/gecmis`'te; mobilde Dashboard'a konmuşlardı.
 *
 * ## Tasarım
 * §3 Bento (%20): boyut = önem. §6.2 Serial Position — en önemli bilgi
 * BAŞTA (StatBar) ve SONDA (Taste CTA); orta unutulur.
 * §8 beş durum: yükleniyor · boş · hata · hazırlanıyor · çevrimdışı.
 */
export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()

  const stats = useStatsPackage()
  const period = usePeriodPackage()
  const pattern = usePatternPackage()
  const profile = useMyProfile()
  const recent = useRecentPlays(5)
  const monthlyRecaps = useRecaps('month')
  const yearlyRecaps = useRecaps('year')
  const platforms = usePlatformConnections()

  // Dönem seçici — şu an paket tek dönem üretiyor; seçim UI'da tutulur ve
  // FAZ 7'de `useHistoryTop`'a bağlanacak. Kilitli dönemler MÜHÜRLÜ görünür.
  const [selectedPeriod, setSelectedPeriod] = React.useState<Period>('month')

  const loading = stats.isLoading || period.isLoading
  const failed = stats.isError || period.isError

  const onRefresh = () => {
    void stats.refetch()
    void period.refetch()
    void pattern.refetch()
    void profile.refetch()
    void recent.refetch()
  }

  const name = profile.data?.display_name ?? profile.data?.username ?? 'Dinleyici'
  const greeting = getGreeting()

  // Son senkron — FreshnessBar için. Birden çok platform varsa EN YENİSİ.
  const lastSync = useMemo(() => {
    const damgalar = (platforms.data ?? [])
      .map((p) => p.lastSyncedAt)
      .filter((d): d is string => Boolean(d))
    if (damgalar.length === 0) return null
    return damgalar.sort().at(-1) ?? null
  }, [platforms.data])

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
  const topTracks = (p?.top_tracks ?? []).slice(0, 5)
  const hourly = pattern.data?.hourly ?? []
  const peakHour = findPeakHour(hourly)
  const peak = peakHour !== null ? hourly.find((h) => h.hour === peakHour) : undefined

  const lastMonthly = monthlyRecaps.data?.[0]
  const lastYearly = yearlyRecaps.data?.[0]

  return (
    <Screen>
      {/* Üst şerit — bildirim · ayarlar · avatar (Efendim kararı) */}
      {/* ⚠ `avatarUrl` verilmiyor: `MyProfile` bu alanı taşımıyor. `UserAvatar`
          fotoğraf yoksa deterministik gradyan + baş harf çiziyor — boş kutu
          değil. Foto desteği FAZ 7'de profil düzenlemeyle gelecek. */}
      <TopBar
        displayName={name}
        onNotifications={() => navigation.navigate('Settings')}
        onSettings={() => navigation.navigate('Settings')}
        onProfile={() => navigation.navigate('Profile')}
      />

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
        {/* ── 1. Genel Bakış + selamlama ── */}
        <FadeIn>
          <Text variant="eyebrow">{greeting}</Text>
          <Text variant="display" style={styles.name} numberOfLines={2}>
            {name}
          </Text>
        </FadeIn>

        {/* ── 2. FreshnessBar ── */}
        <FadeIn delay={30}>
          <View style={styles.freshness}>
            <FreshnessBar
              lastSyncLabel={lastSync ? formatRelativeTime(lastSync) : null}
              onRefresh={onRefresh}
            />
          </View>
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
            {/* ── 3. StatBar — 4 METRİK (web ile eşit) ──
                ⚠ Önceden yalnız 2 metrik vardı (şarkı + sanatçı). Web'de dört
                tane: toplam dinleme · şarkı · sanatçı · tür.
                §3 Bento: 3 eşit kart YASAK → hero + asimetrik satırlar. */}
            <FadeIn delay={60}>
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

            <FadeIn delay={90}>
              <View style={styles.tileRow}>
                <StatTile value={formatNumber(s.unique_tracks)} label="Farklı şarkı" style={styles.tile} />
                <StatTile value={formatNumber(s.unique_artists)} label="Farklı sanatçı" style={styles.tile} />
              </View>
            </FadeIn>

            {/* 4. metrik: tür sayısı — web'in StatBar'ında var. */}
            {s.genres.length > 0 ? (
              <FadeIn delay={110}>
                <View style={styles.tileRow}>
                  <StatTile
                    value={formatNumber(s.genres.length)}
                    label="Farklı tür"
                    style={styles.tile}
                  />
                  <StatTile
                    value={formatNumber(p?.summary.total_tracks ?? 0)}
                    label="Bu dönem şarkı"
                    style={styles.tile}
                  />
                </View>
              </FadeIn>
            ) : null}

            {/* ── 4. Son Dinlenenler ── */}
            {recent.data && recent.data.length > 0 ? (
              <FadeIn delay={140}>
                <View style={styles.section}>
                  <SectionHeader title="Son Dinlenenler" />
                  <Card>
                    {recent.data.map((play, i) => (
                      <React.Fragment key={`${play.trackId ?? 'x'}-${play.playedAt}`}>
                        {i > 0 ? <Divider /> : null}
                        <Pressable
                          onPress={
                            play.trackId
                              ? () =>
                                  navigation.navigate('TrackDetail', {
                                    trackId: play.trackId!,
                                    title: play.title,
                                  })
                              : undefined
                          }
                          disabled={!play.trackId}
                          accessibilityRole={play.trackId ? 'button' : undefined}
                          accessibilityLabel={
                            play.artist ? `${play.title}, ${play.artist}` : play.title
                          }
                          style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
                        >
                          <CoverArt
                            url={play.imageUrl}
                            title={play.title}
                            subtitle={play.artist}
                            size={44}
                          />
                          <View style={styles.recentBody}>
                            <Text variant="body" numberOfLines={1}>
                              {play.title}
                            </Text>
                            {play.artist ? (
                              <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
                                {play.artist}
                              </Text>
                            ) : null}
                          </View>
                          <Text variant="eyebrow">{formatRelativeTime(play.playedAt)}</Text>
                        </Pressable>
                      </React.Fragment>
                    ))}
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {/* ── 5. Recaplerin — Son Aylık + Son Yıllık ── */}
            <FadeIn delay={170}>
              <View style={styles.section}>
                <SectionHeader
                  title="Recaplerin"
                  action="Tümü"
                  onAction={() => goToRecap(navigation)}
                />
                <BentoRow>
                  <RecapQuickCard
                    eyebrow="Son Aylık"
                    label={lastMonthly?.period_label ?? null}
                    onPress={
                      lastMonthly ? () => goToRecap(navigation, lastMonthly.period_label) : undefined
                    }
                  />
                  <RecapQuickCard
                    eyebrow="Son Yıllık"
                    label={lastYearly?.period_label ?? null}
                    onPress={
                      lastYearly ? () => goToRecap(navigation, lastYearly.period_label) : undefined
                    }
                  />
                </BentoRow>
              </View>
            </FadeIn>

            {/* ── 6. Dinlemelerim + dönem seçici ── */}
            {topTracks.length > 0 ? (
              <FadeIn delay={200}>
                <View style={styles.section}>
                  <SectionHeader
                    title="Dinlemelerim"
                    action="Tümü"
                    onAction={() => goToHistory(navigation)}
                  />
                  <View style={styles.periodWrap}>
                    <PeriodSelector
                      value={selectedPeriod}
                      onChange={setSelectedPeriod}
                      allowed={ALL_PERIODS}
                    />
                  </View>
                  <Card>
                    {topTracks.map((t, i) => (
                      <React.Fragment key={t.track_id ?? `${t.title}-${i}`}>
                        {i > 0 ? <Divider /> : null}
                        <Pressable
                          onPress={
                            t.track_id
                              ? () =>
                                  navigation.navigate('TrackDetail', {
                                    trackId: t.track_id!,
                                    title: t.title,
                                  })
                              : undefined
                          }
                          disabled={!t.track_id}
                          accessibilityRole={t.track_id ? 'button' : undefined}
                          accessibilityLabel={`${t.title}, ${t.artist_name}`}
                          style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}
                        >
                          <Text variant="num" color={colors.textTertiary} style={styles.rank}>
                            {i + 1}
                          </Text>
                          <CoverArt
                            url={t.image_url}
                            title={t.title}
                            subtitle={t.artist_name}
                            size={44}
                          />
                          <View style={styles.recentBody}>
                            <Text variant="body" numberOfLines={1}>
                              {t.title}
                            </Text>
                            <Text variant="label" color={colors.textTertiary} numberOfLines={1}>
                              {t.artist_name}
                            </Text>
                          </View>
                          <View style={styles.rowValue}>
                            <Text variant="num" style={styles.rowValueText}>
                              {formatNumber(t.play_count)}
                            </Text>
                            <Text variant="eyebrow">çalma</Text>
                          </View>
                        </Pressable>
                      </React.Fragment>
                    ))}
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {/* ── 7. Dinleme Dağılımı — 24 saat grafiği ── */}
            {hourly.length > 0 ? (
              <FadeIn delay={230}>
                <View style={styles.section}>
                  <SectionHeader title="Dinleme Dağılımı" />
                  <Card>
                    {peakHour !== null && peak ? (
                      <PeakRow
                        label="Zirve Saat"
                        value={peakRangeLabel(peakHour)}
                        hint={{ count: peak.play_count, unit: 'dinleme' }}
                      />
                    ) : null}
                    <HourlyBarChart data={hourly} />
                  </Card>
                </View>
              </FadeIn>
            ) : null}

            {/* ── 8. Taste CTA — S1: Taste YALNIZ burada (sekme değil) ── */}
            <FadeIn delay={260}>
              <PressableCard
                style={styles.ctaCard}
                onPress={() => navigation.navigate('Taste')}
                accessibilityLabel="Müzik zevkini aç"
                accessibilityHint="Sana özel hazırlanmış müzik zevki haritası"
              >
                <Text variant="eyebrow">Müzik Zevkin</Text>
                <Text variant="display" style={styles.ctaHero}>
                  TASTE
                </Text>
                <Text variant="label" color={colors.textSecondary}>
                  Sana özel hazırlanmış müzik zevki haritası
                </Text>
                <View style={styles.ctaAction}>
                  <Text variant="label" color={colors.accent}>
                    Keşfet
                  </Text>
                  <Ionicons name="arrow-forward" size={15} color={colors.accent} />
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
 * Recap hızlı erişim kartı.
 *
 * ⚠ Recap yoksa kart **gizlenmez** — "Hazırlanıyor" der. Düzen bozulmasın
 *   (§7 felsefesi: boş/placeholder yok, durum söylenir).
 */
function RecapQuickCard({
  eyebrow,
  label,
  onPress,
}: {
  eyebrow: string
  label: string | null
  onPress?: () => void
}) {
  const icerik = (
    <>
      <Text variant="eyebrow">{eyebrow}</Text>
      <Text variant="heading" style={{ marginTop: space[1] }} numberOfLines={1}>
        {label ?? 'Hazırlanıyor'}
      </Text>
      <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
        {label ? "Recap'ı aç" : 'Dönem tamamlanınca'}
      </Text>
    </>
  )

  if (!onPress) {
    return <Card style={styles.recapCard}>{icerik}</Card>
  }

  return (
    <PressableCard style={styles.recapCard} onPress={onPress} accessibilityLabel={`${eyebrow}: ${label}`}>
      {icerik}
    </PressableCard>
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
  freshness: { marginTop: space[4] },

  hero: { marginTop: space[6] },
  heroValueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: space[2] },
  /** Kimlik anı — büyük sayı (§5: display yalnız kimlik anlarında). */
  heroValue: { fontSize: 52, lineHeight: 58 },
  heroUnit: { marginLeft: space[2] },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },
  periodWrap: { marginBottom: space[3] },

  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    minHeight: 56,
    paddingVertical: space[2],
  },
  recentBody: { flex: 1, minWidth: 0 },
  rank: { fontSize: 14, width: 20, textAlign: 'right' },
  rowValue: { alignItems: 'flex-end' },
  rowValueText: { fontSize: 14 },
  pressed: { opacity: 0.72 },

  recapCard: { minHeight: 92, justifyContent: 'center' },

  ctaCard: { marginTop: space[8] },
  ctaHero: { fontSize: 40, lineHeight: 46, marginTop: space[1] },
  ctaAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    marginTop: space[4],
    minHeight: 44,
  },
})
