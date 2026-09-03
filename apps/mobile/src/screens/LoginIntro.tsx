import React, { useRef, useState } from 'react'
import {
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { Button, Screen, Text } from '@/components/ui'
import { colors, radius, space } from '@/theme/tokens'

const INTRO_KEY = 'rosso_login_intro_v1'

const SLIDES = [
  {
    key: 'mirror',
    title: 'Spotify shows what you played.',
    body: 'Rosso tells your story — listening history as a mirror.',
  },
  {
    key: 'story',
    title: 'Recap and Journey',
    body: 'A seasonal mirror and a lifelong archive in the same place.',
  },
  {
    key: 'door',
    title: 'The curtain is lifting',
    body: 'Sign in; pick up where you left off.',
  },
] as const

export async function shouldShowLoginIntro(): Promise<boolean> {
  try {
    const seen = await SecureStore.getItemAsync(INTRO_KEY)
    return seen !== '1'
  } catch {
    return true
  }
}

export async function markLoginIntroSeen(): Promise<void> {
  try {
    await SecureStore.setItemAsync(INTRO_KEY, '1')
  } catch {
    /* intro tekrar gösterilebilir — giriş engellenmez */
  }
}

export function LoginIntro({ onDone }: { onDone: () => void }) {
  const { width } = useWindowDimensions()
  const listRef = useRef<FlatList>(null)
  const [index, setIndex] = useState(0)

  function onScroll(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.round(e.nativeEvent.contentOffset.x / width)
    if (next !== index) setIndex(next)
  }

  async function finish() {
    await markLoginIntroSeen()
    onDone()
  }

  function onPrimary() {
    if (index < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: index + 1, animated: true })
      return
    }
    void finish()
  }

  return (
    <Screen>
      <View style={styles.root}>
        {/*
          🔴 FAZ 15.1 — Efendim'in 1. önceliği: *"onboarding web marketing'e
             kıyasla çok geride."*

          Kök neden buradaydı: `curtain` `absoluteFillObject` + `bg` rengi +
          **%92 opaklık** ile tüm ekranı örtüyordu. Yani `Screen`'in sinematik
          atmosferi (iki ışık + vignette) çiziliyor, hemen ardından bu perde
          onu **siliyordu**. Kullanıcının gördüğü şey düz siyah bir zemin
          üstünde üç satır metindi — §19.1'in tarif ettiğinin tam tersi.

          Perde kaldırıldı; atmosfer artık görünüyor. Metnin okunurluğu
          zaten korunuyor: `Screen` atmosferinin opaklık tavanı %16 ve
          vignette metnin arkasını değil kenarları koyulaştırıyor.
        */}
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.key}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={onScroll}
          scrollEventThrottle={16}
          renderItem={({ item }) => (
            <View style={[styles.slide, { width }]}>
              <Text variant="display" style={styles.wordmark}>Rosso</Text>
              {/*
                §5: `display` tipografi YALNIZ kimlik anlarında. Açılış
                ekranı tam olarak odur — eski `heading` (18px) slogan
                cümlesini bir ayar satırı gibi gösteriyordu.

                ⚠ `numberOfLines={3}`: başlıklar iki-üç satıra yayılıyor;
                  `Text` varsayılanı 1 satır + ölçekleme (§19.6), burada
                  ezmek gerekiyor yoksa cümle okunmayacak kadar küçülürdü.
              */}
              <Text
                variant="display"
                style={styles.slideTitle}
                numberOfLines={3}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
              >
                {item.title}
              </Text>
              <Text variant="body" color={colors.textSecondary} style={styles.slideBody}>
                {item.body}
              </Text>
            </View>
          )}
        />
        <View style={styles.footer}>
          <View style={styles.dots} accessibilityRole="tablist">
            {SLIDES.map((s, i) => (
              <View
                key={s.key}
                style={[styles.dot, i === index && styles.dotOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: i === index }}
              />
            ))}
          </View>
          <Button
            label={index < SLIDES.length - 1 ? 'Continue' : 'Continue to sign in'}
            onPress={onPrimary}
          />
          <Pressable onPress={() => void finish()} accessibilityRole="button">
            <Text variant="label" color={colors.textTertiary} style={styles.skip}>
              Atla
            </Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  slide: {
    paddingHorizontal: space[6],
    // Dikeyde ORTALA: eski `flex-start` + `paddingTop: 64` metni tepeye
    // yapıştırıyordu, altta koca bir boşluk kalıyordu ("çok geride" hissinin
    // ikinci sebebi). Sinematik açılışta içerik sahnenin merkezindedir.
    justifyContent: 'center',
    paddingBottom: space[16],
  },
  wordmark: { color: colors.accent, fontSize: 34, marginBottom: space[10] },
  slideTitle: { marginBottom: space[4], fontSize: 34, lineHeight: 42 },
  slideBody: { lineHeight: 24, maxWidth: 320 },
  footer: {
    paddingHorizontal: space[6],
    paddingBottom: space[8],
    gap: space[4],
    alignItems: 'center',
  },
  dots: { flexDirection: 'row', gap: space[2] },
  dot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  dotOn: { backgroundColor: colors.accent, width: 20 },
  skip: { textAlign: 'center', paddingVertical: space[2] },
})
