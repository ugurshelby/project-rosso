import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { SocialScreen, type SocialTab } from '@/screens/SocialScreen'
import { ChatScreen } from '@/screens/ChatScreen'

/**
 * **Social** sekmesi — bottom-nav'ın 4. sırası (Efendim, 2026-08-07).
 *
 * Web'de `/discover` + `/messages` BİRLEŞTİ → `/social`. Üç sekme:
 *   ① Eşleşme   — üstte eşleşmeler, kaydırınca öneriler
 *   ② İstekler  — üstte eşleşme istekleri, altta tanışma istekleri
 *   ③ Sohbetler
 *
 * Her sekme kendi rozetini gösterir; genel rozet bottom-nav'da.
 * "Eşleşme" (aday) ile "Eşleşme İstekleri" (gelen) AYRI sekmelerde —
 * adlandırma karışıklığı böyle çözüldü.
 *
 * ⚠ İçerik FAZ 5'te; burada rota iskeleti kuruluyor.
 */
export type SocialStackParams = SharedDetailParams & {
  /** `tab` — bildirim panelinden derin bağlantı (FAZ 10.4). */
  SocialMain: { tab?: SocialTab } | undefined
  Chat: { conversationId: string; title?: string }
}

const Stack = createNativeStackNavigator<SocialStackParams>()

export function SocialNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      {/* Ekran kendi sekme şeridini çiziyor — üstte ikinci başlık gürültü. */}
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
