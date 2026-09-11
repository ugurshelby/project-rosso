import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { HomeScreen } from '@/screens/HomeScreen'
import { TasteScreen } from '@/screens/TasteScreen'
import { SettingsScreen } from '@/screens/SettingsScreen'
import { DataScreen } from '@/screens/DataScreen'
import { ProfileScreen } from '@/screens/ProfileScreen'
import { NotificationsScreen } from '@/screens/NotificationsScreen'
import { AutomationsScreen } from '@/screens/AutomationsScreen'
import { SocialScreen, type SocialTab } from '@/screens/SocialScreen'
import { ChatScreen } from '@/screens/ChatScreen'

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
  /** Bildirim paneli — üst şeritteki zil (FAZ 10.4; eskiden Ayarlar'a gidiyordu). */
  Notifications: undefined
  /**
   * Otomasyonlar (FAZ 10.7 + 12.6).
   *
   * 🔴 Eskiden Ayarlar'daki "Otomasyonlar" kartı `goToCreatePlaylist()` ile
   *    **Listeler sekmesine** atlıyordu. İki kırık birden: ① semantik yanlış
   *    (otomasyon ≠ playlist oluşturma) ② geri tuşu kullanıcıyı Ayarlar'a
   *    değil **Listeler**'e düşürüyordu — Efendim'in 10.7 bulgusu.
   *    Ekran (`AutomationsScreen`, 179 satır, gerçek veriye bağlı) zaten
   *    vardı; yalnız rotası yoktu.
   */
  Automations: undefined
  SocialMain: { tab?: SocialTab } | undefined
  Chat: { conversationId: string; title?: string }
}

const Stack = createNativeStackNavigator<HomeStackParams>()

export function HomeNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      {/* Ana Sayfa kendi başlığını içeride çiziyor (büyük selamlama) — üstte
          ikinci bir başlık çubuğu gereksiz gürültü olurdu. */}
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />

      {/* Taste — Dashboard'daki CTA kartından (S1: sekme DEĞİL) */}
      <Stack.Screen name="Taste" component={TasteScreen} options={{ title: 'Your Taste' }} />

      {/* Üst şeritten açılanlar */}
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="Data" component={DataScreen} options={{ title: 'Data & connections' }} />
      <Stack.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{ title: 'Notifications' }}
      />
      <Stack.Screen
        name="Automations"
        component={AutomationsScreen}
        options={{ title: 'Automations' }}
      />
      <Stack.Screen name="SocialMain" component={SocialScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({ route }) => ({ title: route.params?.title ?? 'Sohbet' })}
      />

      {sharedDetailScreens(Stack)}
    </Stack.Navigator>
  )
}
