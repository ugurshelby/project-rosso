import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { HomeScreen } from '@/screens/HomeScreen'
import { TasteScreen } from '@/screens/TasteScreen'
import { SettingsScreen } from '@/screens/SettingsScreen'
import { DataScreen } from '@/screens/DataScreen'
import { ProfileScreen } from '@/screens/ProfileScreen'

/**
 * **Dashboard** sekmesi — bottom-nav'ın MERKEZİ, her zaman vurgulu
 * (Efendim, 2026-08-07).
 *
 * Değişenler:
 *   · `History` ÇIKTI → kendi sekmesi oldu (`HistoryNavigator`)
 *   · `Taste`   GİRDİ → sekme değil, Dashboard'daki CTA kartından açılır
 *                       (S1 kararı: "Taste yalnız Dashboard'da")
 *   · `Profile` GİRDİ → sekme değil, ÜST ŞERİTTEKİ AVATAR'dan açılır
 *   · `Settings`/`Data` → üst şeritteki ⚙ ikonundan
 */
export type HomeStackParams = SharedDetailParams & {
  HomeMain: undefined
  Taste: undefined
  Profile: undefined
  Settings: undefined
  Data: undefined
}

const Stack = createNativeStackNavigator<HomeStackParams>()

export function HomeNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      {/* Ana Sayfa kendi başlığını içeride çiziyor (büyük selamlama) — üstte
          ikinci bir başlık çubuğu gereksiz gürültü olurdu. */}
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />

      {/* Taste — Dashboard'daki CTA kartından (S1: sekme DEĞİL) */}
      <Stack.Screen name="Taste" component={TasteScreen} options={{ title: 'Müzik Zevkin' }} />

      {/* Üst şeritten açılanlar */}
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Ayarlar' }} />
      <Stack.Screen name="Data" component={DataScreen} options={{ title: 'Veri & Bağlantılar' }} />

      {sharedDetailScreens(Stack)}
    </Stack.Navigator>
  )
}
