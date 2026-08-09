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
    { ad: 'Ayın en çok dinlenenleri', kural: a?.monthly ?? null },
    { ad: 'Yılın en çok dinlenenleri', kural: a?.yearly ?? null },
  ]

  return (
    <Screen>
      <ScreenScroll>
        <FadeIn>
          <Text variant="eyebrow">LİSTE</Text>
          <Text variant="display" style={styles.title} numberOfLines={2}>
            Yeni Liste
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.lead}>
            Rosso senin için iki yoldan liste üretir: hazır &quot;anlar&quot;dan
            seçersin ya da kendi kuralını kurarsın.
          </Text>
        </FadeIn>

        {/* ── Mobilde YAPILABİLENLER ── */}
        <FadeIn delay={40}>
          <View style={styles.section}>
            <SectionHeader title="Şimdi yapabilecekleri" />
            <View style={{ gap: space[3] }}>
              <YolKarti
                icon="color-palette-outline"
                title="Anlar'dan seç"
                desc="Gecenin Üçü, Sabah, Odak… beş hazır liste, senin verinden"
                onPress={() => navigation.navigate('Mood')}
              />
              <YolKarti
                icon="heart-outline"
                title="Beğenilenlerden başla"
                desc="Beğendiğin şarkıları gözden geçir"
                onPress={() => navigation.navigate('LikedSongs')}
              />
            </View>
          </View>
        </FadeIn>

        {/* ── Otomasyonlar (okuma) ── */}
        <FadeIn delay={70}>
          <View style={styles.section}>
            <SectionHeader title="Otomatik listelerin" />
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
                title="Otomasyonlar yüklenemedi"
                body="Bağlantını kontrol edip tekrar dene."
                action="Tekrar dene"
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
                            k.kural.enabled ? 'Açık' : 'Kapalı',
                            `${formatNumber(k.kural.trackCount)} şarkı`,
                            k.kural.lastRunAt
                              ? `${formatRelativeTime(k.kural.lastRunAt)} çalıştı`
                              : 'Henüz çalışmadı',
                          ].join(' · ')
                        : 'Henüz kurulmadı'}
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
            <SectionHeader title="Yeni kural kurmak" />
            <CinematicCard>
              <Text variant="body" color={colors.textSecondary} style={styles.note}>
                Kural kurmak ve açıp kapatmak Spotify hesabına gerçek bir liste
                yazar. Bu işlemler şimdilik yalnız Rosso web üzerinden yapılıyor —
                geri alınamaz bir eylemi yarım bir akışla açmak istemedik.
              </Text>
              <Button
                label="Web'de aç"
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
