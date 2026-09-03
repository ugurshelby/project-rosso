/**
 * Playlist oluştur + otomasyonlar — web `/playlists/create` karşılığı.
 * **FAZ 12.4**
 *
 * 🔴 ÖNCEKİ HÂL: 20 satır, `PreparingState` — *"Dinleme verin işlendikçe
 *    belirecek."* Kullanıcının 113 listesi vardı; beklenen bir veri yoktu.
 *    Mesaj yalandı (§19.7).
 *
 * ## Kapsam kararı — neden burada YAZMA yok
 *
 * Playlist oluşturma bir **dış etkili yazma** işlemidir: bir sonraki cron
 * turunda kullanıcının Spotify hesabına gerçek bir liste yazar. `SettingsScreen`
 * aynı gerekçeyle hesap silme/dışa aktarmayı web'e bırakıyor: *"bir gece
 * prototipinde onay akışını yarım kurmak, 'oluştur'a basıp ne olduğunu
 * anlamayan kullanıcı üretir."*
 *
 * ⚠ Ama §19.7'nin kuralı net: **ya ekranı yaz, ya girişi kaldır.** Giriş
 *   kaldırılamaz (Listeler hero'sunun üç kartından biri, web'de de var), o
 *   yüzden ekran **yazıldı** — sahte "hazırlanıyor" yerine ne yapabileceğini
 *   ve nereden yapacağını söyleyen gerçek bir yüzey.
 */

import React from 'react'
import { StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { Ionicons } from '@expo/vector-icons'
import {
  Button,
  CinematicCard,
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  ScreenScroll,
  SectionHeader,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { openWeb } from '@/lib/web-base'
import { useAutomations } from '@/lib/library'
import { formatNumber, formatRelativeTime } from '@/lib/format'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, space } from '@/theme/tokens'

export function CreatePlaylistScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const automations = useAutomations()

  const a = automations.data
  const kurallar = [
    { ad: 'This month\'s most played', kural: a?.monthly ?? null },
    { ad: 'The year’s most played', kural: a?.yearly ?? null },
  ]

  return (
    <Screen>
      <ScreenScroll>
        <FadeIn>
          <Text variant="eyebrow">PLAYLIST</Text>
          <Text variant="display" style={styles.title} numberOfLines={2}>
            Yeni Liste
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.lead}>
            Rosso builds lists for you in two ways: pick from ready-made &quot;moments&quot;
            or set your own rule.
          </Text>
        </FadeIn>

        {/* ── Mobilde YAPILABİLENLER ── */}
        <FadeIn delay={40}>
          <View style={styles.section}>
            <SectionHeader title="What you can do now" />
            <View style={{ gap: space[3] }}>
              <YolKarti
                icon="color-palette-outline"
                title="Pick from Moments"
                desc="3am, Morning, Focus… five ready lists, from your data"
                onPress={() => navigation.navigate('Mood')}
              />
              <YolKarti
                icon="heart-outline"
                title="Start from liked songs"
                desc="Look back through songs you liked"
                onPress={() => navigation.navigate('LikedSongs')}
              />
            </View>
          </View>
        </FadeIn>

        {/* ── Otomasyonlar (okuma) ── */}
        <FadeIn delay={70}>
          <View style={styles.section}>
            <SectionHeader title="Your automatic lists" />
            {/*
              ⚠ GÖZDEN GEÇİRME BULGUSU (2026-08-09): burada §8 ihlali vardı —
              `useAutomations` yüklenirken de, hata verirken de kart
              "Henüz kurulmadı" yazıyordu. Bu, FAZ 11.3'te Social'da
              düzelttiğim hatanın **aynısı**: yükleniyor ≠ boş. Kullanıcı
              kurduğu otomasyonu "yok" diye görürdü.
            */}
            {automations.isLoading ? (
              <SkeletonCard lines={2} height={120} />
            ) : automations.isError ? (
              <EmptyState
                tone="error"
                title="Could not load automations"
                body="Check your connection and try again."
                action="Try again"
                onAction={() => void automations.refetch()}
              />
            ) : (
            <CinematicCard>
              {kurallar.map((k, i) => (
                <View key={k.ad} style={[styles.ruleRow, i > 0 && styles.ruleRowSpaced]}>
                  <View style={{ flex: 1 }}>
                    <Text variant="body">{k.ad}</Text>
                    <Text
                      variant="label"
                      color={colors.textTertiary}
                      style={{ marginTop: 2 }}
                    >
                      {k.kural
                        ? [
                            k.kural.enabled ? 'On' : 'Off',
                            `${formatNumber(k.kural.trackCount)} songs`,
                            k.kural.lastRunAt
                              ? `ran ${formatRelativeTime(k.kural.lastRunAt)}`
                              : 'Has not run yet',
                          ].join(' · ')
                        : 'Not set up yet'}
                    </Text>
                  </View>
                </View>
              ))}
            </CinematicCard>
            )}
          </View>
        </FadeIn>

        {/* ── Web'e yönlendirme — dürüst gerekçeyle ── */}
        <FadeIn delay={100}>
          <View style={styles.section}>
            <SectionHeader title="Create a new rule" />
            <CinematicCard>
              <Text variant="body" color={colors.textSecondary} style={styles.note}>
                Setting a rule and turning it on writes a real playlist to your Spotify
                account. For now those actions are only on the Rosso website —
                we did not want to open an irreversible action through a half-built flow.
              </Text>
              <Button
                label="Open on web"
                variant="ghost"
                icon="open-outline"
                onPress={() => void openWeb('/playlists/create')}
                style={{ marginTop: space[4] }}
              />
            </CinematicCard>
          </View>
        </FadeIn>
      </ScreenScroll>
    </Screen>
  )
}

function YolKarti({
  icon,
  title,
  desc,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  desc: string
  onPress: () => void
}) {
  return (
    <PressableCard style={styles.yol} onPress={onPress} accessibilityLabel={`${title} — ${desc}`}>
      <View style={styles.yolIcon}>
        <Ionicons name={icon} size={20} color={colors.textSecondary} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text variant="heading" numberOfLines={1}>
          {title}
        </Text>
        <Text
          variant="label"
          color={colors.textTertiary}
          numberOfLines={2}
          style={{ marginTop: 2 }}
        >
          {desc}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
    </PressableCard>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  lead: { marginTop: space[3], lineHeight: 22 },
  section: { marginTop: space[8] },
  yol: { flexDirection: 'row', alignItems: 'center', gap: space[4], minHeight: 80 },
  yolIcon: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceHi,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleRow: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  ruleRowSpaced: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  note: { lineHeight: 22 },
})
