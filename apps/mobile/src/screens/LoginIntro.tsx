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
import { colors, fontSize, radius, space } from '@/theme/tokens'

const INTRO_KEY = 'rosso_login_intro_v1'

const SLIDES = [
  {
    key: 'mirror',
    title: 'Spotify ne dinlediğini gösterir.',
    body: 'Rosso seni anlatır — dinleme geçmişin bir ayna.',
  },
  {
    key: 'story',
    title: 'Recap ve Journey',
    body: 'Dönemsel ayna ve ömür boyu arşiv aynı ekosistemde.',
  },
  {
    key: 'door',
    title: 'Perde açılıyor',
    body: 'Giriş yap; kaldığın yerden devam et.',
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
        <View style={styles.curtain} aria-hidden />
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
              <Text variant="heading" style={styles.slideTitle}>{item.title}</Text>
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
            label={index < SLIDES.length - 1 ? 'Devam' : 'Girişe geç'}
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
  curtain: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.bg,
    opacity: 0.92,
  },
  slide: {
    paddingHorizontal: space[6],
    paddingTop: space[16],
    justifyContent: 'flex-start',
  },
  wordmark: { color: colors.accent, fontSize: 40, marginBottom: space[8] },
  slideTitle: { marginBottom: space[3], fontSize: fontSize.xl },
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
