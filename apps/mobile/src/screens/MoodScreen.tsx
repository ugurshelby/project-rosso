/**
 * Anlar (mood listeleri) — web `/playlists/mood` karşılığı. **FAZ 12.3**
 *
 * 🔴 ÖNCEKİ HÂL: 20 satır, `PreparingState` — *"Dinleme verin işlendikçe
 *    belirecek."* Ölçüm: paketler canlıda HAZIRDI (her mood 50 şarkı).
 *    Mesaj yalandı. §19.7'nin doğduğu bulgulardan biri.
 *
 * ⚠ Bu ekran DB'ye şarkı sorgusu ATMAZ — web'in ölçülmüş kararı (beş mood'u
 *   çekip yalnız `length` okumak 7,6 sn'ye mal oluyordu). Yalnız hangi
 *   mood'un hazır olduğu okunur; kart, mood'un **kimliğini** (tagline)
 *   gösterir, sayı değil.
 */

import React from 'react'
import { RefreshControl, StyleSheet, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import {
  CinematicCard,
  EmptyState,
  FadeIn,
  PressableCard,
  Screen,
  ScreenScroll,
  SkeletonCard,
  Text,
} from '@/components/ui'
import { MOODS, useMoodReadiness, type MoodDef } from '@/lib/mood'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'
import { colors, radius, space } from '@/theme/tokens'

export function MoodScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<LibraryStackParams>>()
  const hazir = useMoodReadiness()

  if (hazir.isError) {
    return (
      <Screen>
        <EmptyState
          tone="error"
          title="Could not load Moments"
          body="Check your connection and try again."
          action="Try again"
          onAction={() => void hazir.refetch()}
        />
      </Screen>
    )
  }

  const hazirSet = new Set(hazir.data ?? [])

  return (
    <Screen>
      <ScreenScroll
        refreshControl={
          <RefreshControl
            refreshing={hazir.isRefetching}
            onRefresh={() => void hazir.refetch()}
            tintColor={colors.accent}
            colors={[colors.accent]}
            progressBackgroundColor={colors.surface}
          />
        }
      >
        <FadeIn>
          <Text variant="eyebrow">ANLAR</Text>
          {/* Web'in başlığıyla birebir — §0 */}
          <Text variant="display" style={styles.title} numberOfLines={2}>
            The different yous of your day
          </Text>
          <Text variant="body" color={colors.textSecondary} style={styles.subtitle}>
            Rosso pulled moments of your day from your listening pattern. Each one is from your
            data — nobody else’s.
          </Text>
        </FadeIn>

        {hazir.isLoading ? (
          <View style={styles.list}>
            {MOODS.map((m) => (
              <SkeletonCard key={m.key} lines={2} height={104} />
            ))}
          </View>
        ) : (
          <View style={styles.list}>
            {MOODS.map((m, i) => (
              <FadeIn key={m.key} delay={40 + i * 30}>
                <MoodCard
                  mood={m}
                  hazir={hazirSet.has(m.key)}
                  onPress={() =>
                    navigation.navigate('MoodDetail', { moodKey: m.key, label: m.title })
                  }
                />
              </FadeIn>
            ))}
          </View>
        )}
      </ScreenScroll>
    </Screen>
  )
}

/**
 * Mood kartı.
 *
 * §4.1 (Von Restorff): beş kartın YAPISI aynı; her biri yalnız **renkte**
 * ayrışır — mood'un kendi `tint`'i. Bu, paletin tek bilinçli sapmasıdır ve
 * `mobil-design.md` §4.1'de kayıtlıdır.
 *
 * ⚠ Hazır olmayan mood **gizlenmez**, mühürlü gösterilir (§7). Beş mood
 *   sabittir; birini gizlemek düzeni bozar ve kullanıcı "bende neden dört
 *   tane var?" diye sorar.
 */
function MoodCard({
  mood,
  hazir,
  onPress,
}: {
  mood: MoodDef
  hazir: boolean
  onPress: () => void
}) {
  const icerik = (
    <>
      <View style={[styles.tintDot, { backgroundColor: mood.tint }]} />
      <View style={styles.cardBody}>
        <Text variant="heading" numberOfLines={1}>
          {mood.emoji} {mood.title}
        </Text>
        <Text
          variant="label"
          color={colors.textTertiary}
          numberOfLines={2}
          style={{ marginTop: space[1] }}
        >
          {/* §19.7: hazır değilse "hazırlanıyor" demek DOĞRU — paket
              gerçekten üretilmemiş. Yalan olan, yazılmamış ekranda
              aynı mesajı göstermekti. */}
          {hazir ? mood.tagline : 'Preparing — it will appear as your listening data is processed.'}
        </Text>
      </View>
    </>
  )

  if (!hazir) {
    return <CinematicCard style={styles.card}>{icerik}</CinematicCard>
  }

  return (
    <PressableCard
      style={styles.card}
      onPress={onPress}
      accessibilityLabel={`${mood.title} — ${mood.tagline}`}
    >
      {icerik}
    </PressableCard>
  )
}

const styles = StyleSheet.create({
  title: { marginTop: space[1] },
  subtitle: { marginTop: space[3], lineHeight: 22 },
  list: { marginTop: space[8], gap: space[3] },
  card: { flexDirection: 'row', alignItems: 'center', gap: space[4], minHeight: 88 },
  /** Mood kimlik rengi — kartın tamamını boyamak yerine tek işaret (§4). */
  tintDot: { width: 6, alignSelf: 'stretch', borderRadius: radius.full, minHeight: 56 },
  cardBody: { flex: 1, minWidth: 0 },
})
