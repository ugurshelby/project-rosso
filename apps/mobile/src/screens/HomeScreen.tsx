import React, { useMemo } from 'react'
import { Pressable, RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import { LinearGradient } from 'expo-linear-gradient'
import {
  BentoRow,
  Card,
  CinematicCard,
  Divider,
  EmptyState,
  FadeIn,
  FreshnessBar,
  PeriodSelector,
  PressableCard,
  PressableScale,
  PreparingState,
  RowPressable,
  SafeBlurView,
  Screen,
  ScreenScroll,
  SectionHeader,
  SegmentedControl,
  SkeletonCard,
  SkeletonList,
  StatTile,
  Text,
} from '@/components/ui'
import { HourlyBarChart, PeakRow } from '@/components/charts'
import { CoverArt } from '@/components/cover-art'
import { RecapCoverThumb } from '@/components/recap/recap-cover-thumb'
import { TopBar } from '@/components/nav'
import {
  useStatsPackage,
  usePeriodPackage,
  usePatternPackage,
  usePeriodTop,
} from '@/lib/packages'
import { useMyProfile, useRecaps, useConversations } from '@/lib/queries'
import { useAuth } from '@/lib/auth'
import { spotifyVeriIzniGerekliMi } from '@/lib/spotify-veri-izni'
import { useRecentPlays } from '@/lib/catalog'
import { usePlatformConnections } from '@/lib/library'
import { useNotifications } from '@/lib/notifications'
import { useProfilePhoto } from '@/lib/profile-photos'
import { findPeakHour, peakRangeLabel } from '@/lib/chart-scale'
import { formatHours, formatNumber, formatRelativeTime } from '@/lib/format'
import { syncSpotifyNow } from '@/lib/api-client'

import { ALL_PERIODS, type Period } from '@/lib/period'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { fontFamily } from '@/theme/fonts'
import { colors, radius, shadow, space } from '@/theme/tokens'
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
  const { session } = useAuth()
  // Üst şeritteki zil rozeti — okunmamış mesaj + bekleyen istek (FAZ 10.5).
  const bildirimler = useNotifications()
  const conversations = useConversations()
  const unreadChats = (conversations.data ?? []).reduce((n, c) => n + (c.unreadCount ?? 0), 0)
  // FAZ 16.2 — üst şeritteki avatar artık GERÇEK fotoğraf. Eskiden `MyProfile`
  // bu alanı taşımıyor diye hep gradyan çiziliyordu; foto ayrı tabloda
  // (`profile_photos`) + private bucket'ta duruyordu, kolonda değil.
  const kendiFoto = useProfilePhoto(profile.data?.user_id)

  /*
   * Dönem seçici — FAZ 11.1'de GERÇEKTEN bağlandı.
   *
   * 🔴 Önceki hâl: seçim yalnız UI state'inde duruyordu, veri hep
   *    `usePeriodPackage()`ten (tek statik paket) geliyordu. Dört sekme de
   *    aynı sayıyı gösteriyordu — Efendim'in ekranında haftalık listede
   *    249 çalma çıkmıştı, imkânsız bir sayı.
   *
   * Varsayılan `alltime`: paket yolu (hızlı, 0,012 ms) ilk açılışta koşar;
   * kullanıcı dar pencereye geçtiğinde RPC devreye girer.
   */
  const [selectedPeriod, setSelectedPeriod] = React.useState<Period>('alltime')
  const periodTop = usePeriodTop(selectedPeriod)

  /*
   * FAZ 11.2 — Şarkı/Sanatçı toggle'ı.
   *
   * 🔴 `top_artists` **pakette zaten vardı** (sözleşme ölçüldü) ama UI onu
   *    hiç çizmiyordu: kullanıcı sanatçı sıralamasını mobilde göremiyordu.
   *    Web'de iki liste de var — §0 gereği mobilde de olmalı.
   */
  const [topMode, setTopMode] = React.useState<'tracks' | 'artists'>('tracks')

  const loading = stats.isLoading || period.isLoading
  const failed = stats.isError || period.isError

  const onRefresh = async () => {
    try {
      await syncSpotifyNow()
    } catch (e) {
      console.warn('Sync failed in background:', e)
    }
    void stats.refetch()
    void period.refetch()
    void pattern.refetch()
    void profile.refetch()
    void recent.refetch()
    // Seçili dönem de tazelensin — aksi hâlde "Yenile" listeyi güncellemiyor
    // gibi görünürdü (kullanıcı çekiyor, sayı aynı kalıyor).
    periodTop.refetch()
  }

  const name = profile.data?.display_name ?? profile.data?.username ?? 'Listener'
  const greeting = getGreeting()

  // Spotify ile girdi ama veri bağlamadı mı? Mantık ayrı dosyada — bkz.
  // `lib/spotify-veri-izni.ts` başlık yorumu (web ↔ mobil boşluğu).
  const veriIzniGerekli = spotifyVeriIzniGerekliMi(
    session?.user.identities,
    platforms.data?.[0]?.connected ?? false,
    platforms.isLoading,
  )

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
          title="Could not load data"
          body="Check your connection and try again."
          action="Try again"
          onAction={onRefresh}
        />
      </Screen>
    )
  }

  const s = stats.data
  const p = period.data
  // Dönem seçiciye BAĞLI listeler (11.1). `p` yalnız `summary` için duruyor —
  // o metrik "tüm zamanlar" kartında, döneme bağlı değil.
  const topTracks = periodTop.tracks.slice(0, 5)
  const topArtists = periodTop.artists.slice(0, 5)
  const hourly = pattern.data?.hourly ?? []
  const peakHour = findPeakHour(hourly)
  const peak = peakHour !== null ? hourly.find((h) => h.hour === peakHour) : undefined

  const lastMonthly = monthlyRecaps.data?.[0]
  const lastYearly = yearlyRecaps.data?.[0]

  return (
    <Screen>
      {/* Üst şerit — bildirim · ayarlar · avatar (Efendim kararı) */}
      {/* ⚠ FAZ 16.2: `avatarUrl` ARTIK VERİLİYOR. Eski yorum "MyProfile bu
          alanı taşımıyor" diyordu — doğruydu ama eksikti: foto bir kolonda
          değil, `profile_photos` tablosunda + private bucket'ta duruyor.
          Ölçüldü: 34 kullanıcının 34'ünde ana foto var. Foto yoksa
          `UserAvatar` yine deterministik gradyan çiziyor, boş kutu değil.

          🔴 FAZ 10.4/10.5: zil eskiden `navigate('Settings')` idi (K2) ve
          `unreadCount` HİÇ geçilmiyordu — rozet bileşende hazırdı ama hep
          0 kalıyordu. İkisi de bağlandı. */}
      <TopBar
        displayName={name}
        avatarUrl={kendiFoto.url}
        unreadCount={bildirimler.unreadCount}
        unreadChats={unreadChats}
        onNotifications={() => navigation.navigate('Notifications')}
        onChats={() => navigation.navigate('SocialMain', { tab: 'chats' })}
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

        {/* ── Spotify ile girdi ama veri bağlamadı (2026-08-26) ──
            Web ile AYNI sıra: cooldown'dan sonra, her şeyden önce — bu
            durumdaki kullanıcı için dashboard'ın geri kalanı zaten boş
            olacak, önce NEDEN olduğunu söylemek gerekir. */}
        {veriIzniGerekli ? (
          <FadeIn delay={20}>
            <View style={styles.veriIzniBanner}>
              <EmptyState
                icon="musical-notes-outline"
                title="You signed in with Spotify"
                body="One more permission is needed to read your music — for listening history, playlists, and liked songs."
                action="Connect Spotify"
                onAction={() => navigation.navigate('Data')}
              />
            </View>
          </FadeIn>
        ) : null}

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
            <PreparingState what="Your musical identity" />
          </View>
        ) : (
          <>
            {/* ── 3. StatBar — 4 METRİK (web ile eşit) ──
                ⚠ Önceden yalnız 2 metrik vardı (şarkı + sanatçı). Web'de dört
                tane: toplam dinleme · şarkı · sanatçı · tür.
                §3 Bento: 3 eşit kart YASAK → hero + asimetrik satırlar. */}
            <FadeIn delay={60}>
              {/* Sayfanın kimlik anı — `emphasis` ile bir kademe daha güçlü
                  ışık + derin gölge (§19.2). Bu kart zeminden EN ÇOK
                  ayrışması gereken yüzey. */}
              <PressableScale
                weight="card"
                haptic="tap"
                onPress={() => goToHistory(navigation)}
                accessibilityLabel={`All time listening: ${formatHours(s.total_ms)} hours`}
                accessibilityHint="Open listening history"
                style={styles.hero}
              >
                <CinematicCard emphasis>
                  <Text variant="eyebrow">All time</Text>
                  <View style={styles.heroValueRow}>
                    <Text variant="num" style={styles.heroValue}>
                      {formatHours(s.total_ms)}
                    </Text>
                    <Text variant="label" color={colors.textSecondary} style={styles.heroUnit}>
                      hours
                    </Text>
                  </View>
                  <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[2] }}>
                    In the last year you listened for {formatHours(s.total_ms_1y)} hours.
                  </Text>
                </CinematicCard>
              </PressableScale>
            </FadeIn>

            <FadeIn delay={90}>
              <View style={styles.tileRow}>
                <StatTile value={formatNumber(s.unique_tracks)} label="Unique songs" style={styles.tile} />
                <StatTile value={formatNumber(s.unique_artists)} label="Unique artists" style={styles.tile} />
              </View>
            </FadeIn>

            {/* 4. metrik: tür sayısı — web'in StatBar'ında var. */}
            {s.genres.length > 0 ? (
              <FadeIn delay={110}>
                <View style={styles.tileRow}>
                  <StatTile
                    value={formatNumber(s.genres.length)}
                    label="Unique genres"
                    style={styles.tile}
                  />
                  <StatTile
                    value={formatNumber(p?.summary.total_tracks ?? 0)}
                    label="Songs this period"
                    style={styles.tile}
                  />
                </View>
              </FadeIn>
            ) : null}

            {/* ── 4. Son Dinlenenler ── */}
            {recent.data && recent.data.length > 0 ? (
              <FadeIn delay={140}>
                <View style={styles.section}>
                  <SectionHeader title="Recently played" />
                  <CinematicCard>
                    {recent.data.map((play, i) => (
                      <React.Fragment key={`${play.trackId ?? 'x'}-${play.playedAt}`}>
                        {i > 0 ? <Divider /> : null}
                        <RowPressable
                          onPress={
                            play.trackId
                              ? () =>
                                  navigation.navigate('TrackDetail', {
                                    trackId: play.trackId!,
                                    title: play.title,
                                  })
                              : () => {}
                          }
                          accessibilityLabel={
                            play.artist ? `${play.title}, ${play.artist}` : play.title
                          }
                          accessibilityHint="Open song details"
                        >
                          <View style={styles.recentRow}>
                            <CoverArt
                              url={play.imageUrl}
                              title={play.title}
                              subtitle={play.artist}
                              trackId={play.trackId ?? undefined}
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
                          </View>
                        </RowPressable>
                      </React.Fragment>
                    ))}
                  </CinematicCard>
                </View>
              </FadeIn>
            ) : null}

            {/* ── 5. Recaplerin — Son Aylık + Son Yıllık ── */}
            <FadeIn delay={170}>
              <View style={styles.section}>
                <SectionHeader
                  title="Your Recaps"
                  action="All"
                  onAction={() => goToRecap(navigation)}
                />
                <BentoRow>
                  {/* FAZ 13.7 — vibe görseli. `RecapCoverThumb` zaten vardı ama
                      Ana Sayfa kartlarında kullanılmıyordu; ayrıca `WEB_BASE`
                      APK'da boş olduğu için (K1) görsel HİÇ gelmiyordu.
                      İkisi de FAZ 10.1'de düzeldi. */}
                  <RecapQuickCard
                    eyebrow="Latest monthly"
                    label={lastMonthly?.period_label ?? null}
                    userId={profile.data?.user_id ?? null}
                    periodType="month"
                    onPress={
                      lastMonthly ? () => goToRecap(navigation, lastMonthly.period_label) : undefined
                    }
                  />
                  <RecapQuickCard
                    eyebrow="Latest yearly"
                    label={lastYearly?.period_label ?? null}
                    userId={profile.data?.user_id ?? null}
                    periodType="year"
                    onPress={
                      lastYearly ? () => goToRecap(navigation, lastYearly.period_label) : undefined
                    }
                  />
                </BentoRow>
              </View>
            </FadeIn>

            {/* ── 6. Dinlemelerim + dönem seçici + Şarkı/Sanatçı (11.1/11.2) ── */}
            <FadeIn delay={200}>
              <View style={styles.section}>
                <SectionHeader
                  title="Listening history"
                  action="All"
                  onAction={() => goToHistory(navigation)}
                />
                <View style={styles.periodWrap}>
                  <PeriodSelector
                    value={selectedPeriod}
                    onChange={setSelectedPeriod}
                    allowed={ALL_PERIODS}
                  />
                </View>
                <View style={styles.periodWrap}>
                  <SegmentedControl
                    label="List type"
                    value={topMode}
                    onChange={setTopMode}
                    options={[
                      { value: 'tracks', label: 'Song' },
                      { value: 'artists', label: 'Artist' },
                    ]}
                  />
                </View>

                {/*
                 * ⚠ §8 beş durum: dönem değiştiğinde RPC yeniden koşuyor.
                 *   Eskiden bu bölüm `topTracks.length > 0` ise çiziliyordu —
                 *   dar pencerede veri yokken bölüm TAMAMEN kayboluyordu ve
                 *   kullanıcı seçtiği sekmenin çalışıp çalışmadığını
                 *   anlayamıyordu. Artık durum söyleniyor.
                 */}
                {periodTop.isLoading ? (
                  <SkeletonList rows={5} />
                ) : periodTop.isError ? (
                  <EmptyState
                    tone="error"
                    title="Could not load this period"
                    body="Check your connection and try again."
                    action="Try again"
                    onAction={periodTop.refetch}
                  />
                ) : topMode === 'tracks' ? (
                  topTracks.length === 0 ? (
                    <EmptyState
                      title="No listening in this period"
                      body="No recorded plays in the range you picked. Try a wider period."
                    />
                  ) : (
                    <CinematicCard>
                      {topTracks.map((t, i) => (
                        <React.Fragment key={t.track_id || `${t.title}-${i}`}>
                          {i > 0 ? <Divider /> : null}
                          <RowPressable
                            onPress={
                              t.track_id
                                ? () =>
                                    navigation.navigate('TrackDetail', {
                                      trackId: t.track_id,
                                      title: t.title,
                                    })
                                : () => {}
                            }
                            accessibilityLabel={`${t.title}, ${t.artist_name ?? 'unknown artist'}`}
                            accessibilityHint="Open track details"
                          >
                            <View style={styles.recentRow}>
                              <Text variant="num" color={colors.textTertiary} style={styles.rank}>
                                {i + 1}
                              </Text>
                              <CoverArt
                                url={t.image_url}
                                title={t.title}
                                subtitle={t.artist_name}
                                trackId={t.track_id}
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
                                <Text variant="eyebrow">plays</Text>
                              </View>
                            </View>
                          </RowPressable>
                        </React.Fragment>
                      ))}
                    </CinematicCard>
                  )
                ) : topArtists.length === 0 ? (
                  <EmptyState
                    title="No artists in this period"
                    body="No recorded plays in the range you picked. Try a wider period."
                  />
                ) : (
                  <CinematicCard>
                    {topArtists.map((a, i) => (
                      <React.Fragment key={`${a.artist_name}-${i}`}>
                        {i > 0 ? <Divider /> : null}
                        <RowPressable
                          onPress={() =>
                            navigation.navigate('ArtistDetail', { artistName: a.artist_name })
                          }
                          accessibilityLabel={a.artist_name}
                          accessibilityHint="Open artist details"
                        >
                          <View style={styles.recentRow}>
                            <Text variant="num" color={colors.textTertiary} style={styles.rank}>
                              {i + 1}
                            </Text>
                            {/* Sanatçı görseli daire — şarkı kapağından ayrışsın
                                (kullanıcı listenin türünü şekilden anlar). */}
                            <CoverArt
                              url={a.image_url}
                              title={a.artist_name}
                              isArtistCard={true}
                              size={44}
                              radius={22}
                            />
                            <View style={styles.recentBody}>
                              <Text variant="body" numberOfLines={1}>
                                {a.artist_name}
                              </Text>
                            </View>
                            <View style={styles.rowValue}>
                              <Text variant="num" style={styles.rowValueText}>
                                {formatNumber(a.play_count)}
                              </Text>
                              <Text variant="eyebrow">plays</Text>
                            </View>
                          </View>
                        </RowPressable>
                      </React.Fragment>
                    ))}
                  </CinematicCard>
                )}
              </View>
            </FadeIn>

            {/* ── 7. Dinleme Dağılımı — 24 saat grafiği ── */}
            {hourly.length > 0 ? (
              <FadeIn delay={230}>
                <View style={styles.section}>
                  <SectionHeader title="Listening pattern" />
                  <CinematicCard>
                    {peakHour !== null && peak ? (
                      <PeakRow
                        label="Peak hour"
                        value={peakRangeLabel(peakHour)}
                        hint={{ count: peak.play_count, unit: 'plays' }}
                      />
                    ) : null}
                    <HourlyBarChart data={hourly} />
                  </CinematicCard>
                </View>
              </FadeIn>
            ) : null}

            {/* ── 8. Taste CTA — Liquid Glass & Living Gradient Bento Kartı ── */}
            <FadeIn delay={260}>
              <View style={styles.tasteCtaWrapper}>
                {/* Canlı arkadan vuran gradyan aurası */}
                <View style={styles.tasteAura} pointerEvents="none">
                  <LinearGradient
                    colors={['rgba(124, 92, 255, 0.45)', 'rgba(236, 72, 153, 0.22)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                </View>

                <PressableScale
                  weight="card"
                  haptic="tap"
                  onPress={() => navigation.navigate('Taste')}
                  accessibilityRole="button"
                  accessibilityLabel="Open Taste - Your musical identity"
                  accessibilityHint="Explore your taste map, archetype and musical DNA"
                  style={styles.tastePressable}
                >
                  <SafeBlurView
                    intensity={28}
                    tint="dark"
                    style={styles.tasteCtaCard}
                  >
                    <LinearGradient
                      colors={['rgba(255, 255, 255, 0.08)', 'rgba(22, 20, 31, 0.75)', 'rgba(10, 9, 16, 0.85)']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 0.8, y: 1 }}
                      style={StyleSheet.absoluteFill}
                      pointerEvents="none"
                    />

                    <Text variant="eyebrow" color="rgba(255, 255, 255, 0.75)">
                      YOUR MUSICAL IDENTITY
                    </Text>

                    <Text style={styles.ctaHero}>
                      TASTE
                    </Text>

                    <Text variant="body" color={colors.textSecondary} style={styles.ctaSub}>
                      Your musical identity · A deep analysis of your listening habits
                    </Text>

                    <View style={styles.tasteDiscoverBtn}>
                      <Text variant="body" style={styles.tasteDiscoverBtnText}>
                        Discover
                      </Text>
                      <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
                    </View>
                  </SafeBlurView>
                </PressableScale>
              </View>
            </FadeIn>

            {/* ── 9. Sosyal Keşif CTA — Mavi-Mor Yaşayan Gradyan ── */}
            <FadeIn delay={290}>
              <PressableScale
                weight="card"
                haptic="tap"
                onPress={() => navigation.navigate('SocialMain')}
                accessibilityLabel="Sosyal Keşif"
                accessibilityHint="Zevk ikizlerini bul"
                style={styles.ctaWrapper}
              >
                <CinematicCard style={styles.socialCtaCard}>
                  <LinearGradient
                    colors={['rgba(59, 130, 246, 0.22)', 'rgba(124, 92, 255, 0.14)', 'transparent']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={StyleSheet.absoluteFill}
                    pointerEvents="none"
                  />
                  <Text variant="eyebrow" color="rgba(255,255,255,0.7)">
                    KEŞİF
                  </Text>
                  <Text variant="heading" style={styles.socialCtaTitle}>
                    Zevk İkizleri & Keşif
                  </Text>
                  <Text variant="label" color={colors.textSecondary} style={{ marginTop: space[1] }}>
                    Şu an seninle aynı şeyi dinleyenler var.
                  </Text>
                  <View style={styles.ctaPillButton}>
                    <Text variant="label" color={colors.accent} style={{ fontWeight: '700' }}>
                      Keşfet
                    </Text>
                    <Ionicons name="arrow-forward" size={15} color={colors.accent} />
                  </View>
                </CinematicCard>
              </PressableScale>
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
  userId,
  periodType,
  onPress,
}: {
  eyebrow: string
  label: string | null
  userId?: string | null
  periodType?: 'month' | 'year'
  onPress?: () => void
}) {
  const icerik = (
    <>
      {/* Vibe görseli — yalnız gerçek bir recap varsa. "Hazırlanıyor"
          kartına kapak koymak, olmayan bir şeyi varmış gibi gösterirdi. */}
      {label && userId && periodType ? (
        <RecapCoverThumb
          userId={userId}
          periodLabel={label}
          periodType={periodType}
          size={40}
          style={{ marginBottom: space[2] }}
        />
      ) : null}
      <Text variant="eyebrow">{eyebrow}</Text>
      <Text variant="heading" style={{ marginTop: space[1] }} numberOfLines={1}>
        {label ?? 'Preparing'}
      </Text>
      <Text variant="label" color={colors.textTertiary} style={{ marginTop: space[1] }}>
        {label ? "Open Recap" : 'When the period ends'}
      </Text>
    </>
  )

  if (!onPress) {
    return <CinematicCard style={styles.recapCard}>{icerik}</CinematicCard>
  }

  return (
    <PressableScale
      weight="card"
      haptic="tap"
      style={styles.recapCardWrapper}
      onPress={onPress}
      accessibilityLabel={`${eyebrow}: ${label}`}
    >
      <CinematicCard style={styles.recapCard}>{icerik}</CinematicCard>
    </PressableScale>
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
  if (h < 6) return 'Good night'
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

const styles = StyleSheet.create({
  name: { marginTop: space[1] },
  preparingWrap: { minHeight: 360 },
  freshness: { marginTop: space[4] },
  veriIzniBanner: { marginTop: space[4] },

  hero: { marginTop: space[6] },
  heroValueRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: space[2] },
  /** Kimlik anı — büyük sayı (Bebas Neue analytics font). */
  heroValue: {
    fontFamily: fontFamily.analytics,
    fontSize: 56,
    lineHeight: 60,
    letterSpacing: 0.5,
    color: colors.textPrimary,
  },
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
  pressed: { backgroundColor: colors.elev1, borderRadius: radius.md },

  recapCardWrapper: { flex: 1 },
  recapCard: { minHeight: 92, justifyContent: 'center' },

  ctaWrapper: { marginTop: space[8] },
  tasteCtaWrapper: {
    marginTop: space[8],
    position: 'relative',
  },
  tasteAura: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.xl,
    transform: [{ scale: 1.05 }],
    opacity: 0.65,
  },
  tastePressable: {
    borderRadius: radius.xl,
  },
  tasteCtaCard: {
    padding: space[5],
    borderRadius: radius.xl,
    borderColor: 'rgba(124, 92, 255, 0.35)',
    borderWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
    overflow: 'hidden',
    ...shadow.card,
  },
  socialCtaCard: {
    padding: space[5],
    borderColor: 'rgba(59, 130, 246, 0.28)',
    borderWidth: 1,
  },
  socialCtaTitle: { marginTop: space[1], fontSize: 22 },
  ctaHero: {
    fontFamily: fontFamily.analytics,
    fontSize: 44,
    lineHeight: 48,
    marginTop: space[1],
    color: colors.textPrimary,
    letterSpacing: 0.5,
  },
  ctaSub: {
    marginTop: space[1],
    lineHeight: 20,
  },
  tasteDiscoverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[2],
    marginTop: space[4],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    minHeight: 40,
    ...shadow.card,
  },
  tasteDiscoverBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  ctaPillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space[2],
    marginTop: space[4],
    paddingHorizontal: space[4],
    paddingVertical: space[2],
    borderRadius: radius.md,
    backgroundColor: 'rgba(124, 92, 255, 0.15)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(124, 92, 255, 0.35)',
    minHeight: 44,
  },
})
