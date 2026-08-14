import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { RecapScreen } from '@/screens/RecapScreen'
import { RecapStoryScreen } from '@/screens/RecapStoryScreen'
import { JourneyYearsScreen } from '@/screens/JourneyYearsScreen'
import { JourneyImmersiveScreen } from '@/screens/JourneyImmersiveScreen'

/**
 * **Recap** sekmesi — bottom-nav'ın 2. sırası.
 *
 * Liste (arşiv) → story-deck (kart kart) + **Journey**.
 * `recap-journey-design.md`: liste = Dashboard katmanı, story = anlatı
 * katmanı — mobilde aynı sekme içinde push ile geçiş.
 *
 * 🔴 JOURNEY BURAYA TAŞINDI (Efendim, 2026-08-07):
 *    *"Journey her iki yerde de EN ÜSTTE hero section olarak olacak —
 *    journey bizim imzamız, onu parlatacağız."*
 *    Eskiden `TasteNavigator` (Zevkin sekmesi) altındaydı; o sekme kalktı.
 *
 * §2.3: Recap story ve Journey immersive **tam ekran** — tab bar gizlenir,
 * çıkış ✕ ile (geri tuşu da çalışır).
 */
export type RecapStackParams = SharedDetailParams & {
  RecapList: undefined
  RecapStory: { periodLabel: string }
  JourneyYears: undefined
  JourneyImmersive: { year?: number } | undefined
}

const Stack = createNativeStackNavigator<RecapStackParams>()

export function RecapNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="RecapList" component={RecapScreen} options={{ headerShown: false }} />

      {/*
        Tam ekran sahneler — `fade` geçiş, sinematik his (§2.3).

        🔴 K3/K5 (2026-08-14): `gestureEnabled: false` ZORUNLU.
           `screen-options.ts`'te kaydırarak geri **global olarak açıldı**;
           bu iki sahne o kuralın istisnasıdır:

           ① §9.2: tam ekran sahnelerden çıkış **✕ ile** olur, geri değil —
             sahne bir "sayfa" değil, girilip çıkılan bir yerdir.
           ② Recap story YATAY `FlatList` — sağa kaydırma kart gezinmesidir.
             Geri jesti açık kalsaydı iki tanıyıcı aynı hareket için
             yarışırdı (`apple-design` §10: yarışan tanıyıcı bırakılmaz).

        ⚠ Android donanım geri tuşu yine çalışır (§2.4) — kapatılan yalnız
          kaydırma jesti.
      */}
      <Stack.Screen
        name="RecapStory"
        component={RecapStoryScreen}
        options={{ headerShown: false, animation: 'fade', gestureEnabled: false }}
      />
      <Stack.Screen
        name="JourneyYears"
        component={JourneyYearsScreen}
        options={{ title: 'Müzikal Yolculuk' }}
      />
      <Stack.Screen
        name="JourneyImmersive"
        component={JourneyImmersiveScreen}
        options={{ headerShown: false, animation: 'fade', gestureEnabled: false }}
      />

      {sharedDetailScreens(Stack)}
    </Stack.Navigator>
  )
}
