import React from 'react'
import { RefreshControl, StyleSheet, View, ScrollView, Image } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Card,
  CinematicCard,
  EmptyState,
  FadeIn,
  PreparingState,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  StatTile,
  Text,
} from '@/components/ui'
import { CoverArt } from '@/components/cover-art'
import { GenreDnaBar, HourlyBarChart } from '@/components/charts'
import {
  CHRONOTYPE_DESCRIPTION,
  CHRONOTYPE_LABEL,
  deriveChronotype,
  usePatternPackage,
  useTastePackage,
  useTopStrips,
} from '@/lib/packages'
import { formatNumber, titleCaseGenre } from '@/lib/format'
import { getGenreColor } from '@/lib/genre-colors'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import { VIBE_CARDS } from '@/lib/vibe-cards/data'
import { getWebBase } from '@/lib/web-base'
import { useMyProfile } from '@/lib/queries'
import { usePublicProfile } from '@/lib/public-profile'
import { L3BentoTaste } from '@/components/taste/L3BentoTaste'
import { IdentityPillars } from '@/components/taste/IdentityPillars'
import type { HomeStackParams } from '@/navigation/HomeNavigator'
import { colors, radius, shadow, space } from '@/theme/tokens'
import { fontFamily } from '@/theme/fonts'

// ── Müzikal Kimlik Algoritması (Web Paritesi) ──────────────────────────────────
const IDENTITY_NAMES: Record<string, Record<string, string>> = {
  'Jazz':         { night: 'Night jazz wanderer', morning: 'Morning improviser', noon: 'Afternoon soloist', evening: 'Evening jazz hand' },
  'Electronic':   { night: 'Night frequency hunter', morning: 'Morning signal hunter', noon: 'Afternoon wave rider', evening: 'Evening circuit' },
  'Metal':        { night: 'Night steel rhythm', morning: 'Morning riff hunter', noon: 'Afternoon noise', evening: 'Evening iron voice' },
  'Folk':         { night: 'Night storyteller', morning: 'Morning nature voice', noon: 'Afternoon lute wanderer', evening: 'Evening tale-teller' },
  'Alternative':  { night: 'Night off-path', morning: 'Morning quiet rebel', noon: 'Afternoon outsider', evening: 'Evening other' },
  'Classical':    { night: 'Night orchestra listener', morning: 'Morning symphony traveler', noon: 'Afternoon classical soul', evening: 'Evening maestro' },
  'Pop':          { night: 'Night pop wanderer', morning: 'Morning melody hunter', noon: 'Afternoon rhythm driver', evening: 'Evening glow' },
  'Hip-Hop':      { night: 'Night rhythm hunter', morning: 'Morning beat collector', noon: 'Afternoon flow carrier', evening: 'Evening rhyme' },
  'R&B':          { night: 'Night soul carrier', morning: 'Morning groove traveler', noon: 'Afternoon soul listener', evening: 'Evening rhythm soul' },
  'Latin':        { night: 'Night latin fire', morning: 'Morning cumbia traveler', noon: 'Afternoon ritmo listener', evening: 'Evening salsa soul' },
  'Blues':        { night: 'Night blues wanderer', morning: 'Morning sorrow traveler', noon: 'Afternoon deep tone', evening: 'Evening blues carrier' },
  'Rock':         { night: 'Night rock traveler', morning: 'Morning guitar hunter', noon: 'Afternoon riff listener', evening: 'Evening distortion soul' },
  'Indie':        { night: 'Night independent soul', morning: 'Morning lo-fi carrier', noon: 'Afternoon quiet rebel', evening: 'Evening indie listener' },
  'Soul':         { night: 'Night soul carrier', morning: 'Morning warm voice', noon: 'Afternoon soul collector', evening: 'Evening deep soul' },
  'Arabesque':    { night: 'Night arabesque traveler', morning: 'Morning deep melancholy', noon: 'Afternoon makam listener', evening: 'Evening melancholy soul' },
  'Country':      { night: 'Night road listener', morning: 'Morning rural soul', noon: 'Afternoon dust-road traveler', evening: 'Evening cowboy voice' },
}

const CHRONO_FALLBACK: Record<string, string> = {
  night: 'Night listener',
  morning: 'Morning listener',
  noon: 'Afternoon listener',
  evening: 'Evening listener',
}

const IDENTITY_DESCRIPTIONS: Record<string, string> = {
  night: 'You listen in the night hours; you find rhythm in the quiet.',
  morning: 'You start the day with music.',
  noon: 'Music meets you in the middle of the day.',
  evening: 'Music is with you as the day closes.',
}

/**
 * Zevkin — müzik kimliği (Web /taste tam paritesi).
 *
 * Bölümler:
 * 1. Hero Section: 1:1 Kare Vibe Card + Ambient Glow + Barlow SC 700 Karakter Manşeti + Vibe Archetype
 * 2. Özet İstatistikler: Benzersiz türler ve toplam çalma
 * 3. L3 Bento Grid: Ayna Tezatı & Küratör Davranışı (Web L3 Analizi)
 * 4. Karakterinin 3 Taşı: The Three Pillars (Deep, Come and Go, Constant)
 * 5. Two Strips: Right Now ve Constants (Gerçek 1:1 kare kapaklar, harf placeholder'ı yok)
 * 6. Saatlik Ritim: 24 saatlik dinleme dağılımı
 * 7. Tür DNA'sı: Renkli kategori dağılım çubukları ve tabular yüzdeler
 */
export function TasteScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<HomeStackParams>>()
  const taste = useTastePackage()
  const pattern = usePatternPackage()
  const strips = useTopStrips()

  const myProfile = useMyProfile()
  const username = myProfile.data?.username
  const publicProfile = usePublicProfile(username ?? null)
  const identityWords = publicProfile.data?.identityWords ?? []

  const loading = taste.isLoading || pattern.isLoading || strips.isLoading
  const failed = taste.isError || pattern.isError || strips.isError

  const onRefresh = () => {
    void taste.refetch()
    void pattern.refetch()
    void strips.refetch()
    void publicProfile.refetch()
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
  const dominantColor = dominant ? getGenreColor(dominant.genre) : colors.accent
  const vibeCardId = matchVibeCard(null, dominantGenreName)
  const vibeCardMeta = VIBE_CARDS[vibeCardId] ?? VIBE_CARDS['neon-drifter']
  const webBase = getWebBase() || 'https://project-rosso.vercel.app'
  const vibeCardUrl = `${webBase}/vibe-cards/${vibeCardId}.webp`

  // Müzikal Karakter Başlığı ve Açıklaması
  const topGenre = dominant?.genre ?? ''
  const nameMap = topGenre
    ? Object.keys(IDENTITY_NAMES).find(
        (k) => topGenre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(topGenre.toLowerCase())
      )
    : null

  const chronoKey = chronotype ?? 'night'
  const characterTitle = nameMap
    ? (IDENTITY_NAMES[nameMap]?.[chronoKey] ?? CHRONO_FALLBACK[chronoKey] ?? 'Music wanderer')
    : (CHRONO_FALLBACK[chronoKey] ?? 'Music wanderer')

  const characterDescription = IDENTITY_DESCRIPTIONS[chronoKey] ?? 'Your musical patterns describe you.'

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
            <SkeletonCard lines={4} height={280} />
            <SkeletonCard lines={6} height={260} />
            <SkeletonCard lines={4} height={200} />
          </View>
        ) : !t || genres.length === 0 ? (
          <View style={styles.preparingWrap}>
            <PreparingState what="Your Taste" />
          </View>
        ) : (
          <>
            {/* ── 1. Hero Section: 1:1 Kare Vibe Card + Karakter Manşeti ── */}
            <FadeIn delay={40}>
              <CinematicCard emphasis style={styles.heroCard}>
                {/* 1:1 Kare Vibe Card & Ambient Glow (Kırpılmadan tam oran) */}
                <View style={styles.vibeCardStage}>
                  <View
                    style={[
                      styles.ambientGlow,
                      { backgroundColor: dominantColor },
                    ]}
                  />
                  <View style={styles.vibeCardArt}>
                    <Image
                      source={{ uri: vibeCardUrl }}
                      style={styles.vibeImage}
                      resizeMode="cover"
                    />
                    <View style={styles.vibeTag}>
                      <Text variant="eyebrow" style={styles.vibeTagText}>
                        LASTING IDENTITY
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Karakter Manşeti & Açıklama */}
                <View style={styles.identityInfo}>
                  <Text variant="eyebrow" color={colors.accent}>
                    WHO YOU ARE
                  </Text>
                  <Text style={styles.characterTitle}>
                    {characterTitle}
                  </Text>
                  <Text variant="body" color={colors.textSecondary} style={styles.characterDesc}>
                    {characterDescription}
                  </Text>

                  {/* Arketip ve Baskın Tür Rozetleri */}
                  <View style={styles.badgeRow}>
                    <View style={styles.archetypeBadge}>
                      <Ionicons name="sparkles" size={12} color={colors.accent} />
                      <Text variant="eyebrow" color={colors.accent} style={styles.archetypeText}>
                        VIBE ARCHETYPE: {vibeCardMeta.nameEn.toUpperCase()}
                      </Text>
                    </View>
                    {dominant ? (
                      <View style={styles.dominantPill}>
                        <View style={[styles.dominantDot, { backgroundColor: dominantColor }]} />
                        <Text variant="label" color={colors.textSecondary}>
                          {titleCaseGenre(dominant.genre)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </CinematicCard>
            </FadeIn>

            {/* ── 2. Özet Metrikler ── */}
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

            {/* ── 3. L3 Bento Grid (Ayna Tezatı & Küratör Davranışı) ── */}
            <FadeIn delay={100}>
              <View style={styles.section}>
                <SectionHeader title="Depth Analysis" />
                <L3BentoTaste identityWords={identityWords} />
              </View>
            </FadeIn>

            {/* ── 4. Karakterinin 3 Taşı (The Three Pillars) ── */}
            <FadeIn delay={120}>
              <View style={styles.section}>
                <SectionHeader title="The Three Pillars" />
                <IdentityPillars words={identityWords} />
              </View>
            </FadeIn>

            {/* ── 5. Right Now ve Constants (Gerçek 1:1 Kare Kapaklar) ── */}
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
                          url={track.image_url}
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
                          url={track.image_url}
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

            {/* ── 6. Saatlik Ritim ── */}
            {hourly.length > 0 ? (
              <FadeIn delay={160}>
                <View style={styles.section}>
                  <SectionHeader title="Hour of day" />
                  <Card>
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

            {/* ── 7. Tür DNA'sı ── */}
            <FadeIn delay={180}>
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
          </>
        )}
      </ScreenScroll>
    </Screen>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  preparingWrap: { minHeight: 360 },

  heroCard: {
    marginTop: space[6],
    padding: space[4],
    borderRadius: radius.xl,
    backgroundColor: 'rgba(22, 20, 31, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderTopColor: 'rgba(255, 255, 255, 0.16)',
  },
  vibeCardStage: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginBottom: space[4],
  },
  ambientGlow: {
    position: 'absolute',
    width: '85%',
    height: '85%',
    borderRadius: radius.full,
    opacity: 0.35,
    transform: [{ scale: 1.05 }],
  },
  vibeCardArt: {
    width: '100%',
    height: '100%',
    borderRadius: radius.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: colors.surfaceHi,
    position: 'relative',
    ...shadow.card,
  },
  vibeImage: {
    width: '100%',
    height: '100%',
  },
  vibeTag: {
    position: 'absolute',
    top: space[3],
    left: space[3],
    paddingHorizontal: space[2],
    paddingVertical: 3,
    borderRadius: radius.sm,
    backgroundColor: 'rgba(10, 9, 16, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  vibeTagText: {
    fontSize: 10,
    letterSpacing: 1.2,
    color: colors.textPrimary,
  },
  identityInfo: {
    gap: space[1],
  },
  characterTitle: {
    fontFamily: fontFamily.socialBold,
    fontSize: 28,
    lineHeight: 34,
    color: colors.textPrimary,
    letterSpacing: -0.5,
    marginTop: space[1],
  },
  characterDesc: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: space[1],
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: space[2],
    marginTop: space[3],
  },
  archetypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(124, 92, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(124, 92, 255, 0.3)',
  },
  archetypeText: {
    fontSize: 11,
    letterSpacing: 0.8,
  },
  dominantPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[3],
    paddingVertical: space[1],
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dominantDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  tileRow: { flexDirection: 'row', gap: space[3], marginTop: space[3] },
  tile: { flex: 1 },

  section: { marginTop: space[8] },
  stripScroll: { gap: space[3], paddingRight: space[5] },
  stripItem: { width: 112 },
  stripTitle: { marginTop: space[2], marginBottom: 2 },

  genreRowSpaced: { marginTop: space[4] },
})
