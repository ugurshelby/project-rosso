import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { ProfileScreen } from '@/screens/ProfileScreen'
import { SettingsScreen } from '@/screens/SettingsScreen'
import { DataScreen } from '@/screens/DataScreen'
import { AutomationsScreen } from '@/screens/AutomationsScreen'
import { SocialNavigator } from '@/navigation/SocialNavigator'

/**
 * Profil sekmesi + hesap işleri.
 *
 * design.md §5: Ayarlar/Veri/Otomasyonlar NADİR kullanılır → 6. sekme olmaz,
 * Profil'den push edilir ("Drawer yalnız ayarlar/yardım gibi ikincil linkler"
 * kalıbının liste hâli).
 *
 * Sosyal (Keşif+Mesajlar) bu turda ana sekmeden çıktı (Efendim'in müzik odaklı
 * önceliği, 2026-08-04) ama KOD SİLİNMEDİ — buradan erişilebilir kalıyor.
 */
export type ProfileStackParams = {
  ProfileMain: undefined
  Settings: undefined
  Data: undefined
  Automations: undefined
  Social: undefined
}

const Stack = createNativeStackNavigator<ProfileStackParams>()

export function ProfileNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="ProfileMain" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Ayarlar' }} />
      <Stack.Screen name="Data" component={DataScreen} options={{ title: 'Veri' }} />
      <Stack.Screen
        name="Automations"
        component={AutomationsScreen}
        options={{ title: 'Otomasyonlar' }}
      />
      {/* Sosyal kendi iç stack'ini yönetiyor — çift header olmasın. */}
      <Stack.Screen name="Social" component={SocialNavigator} options={{ headerShown: false }} />
    </Stack.Navigator>
  )
}
