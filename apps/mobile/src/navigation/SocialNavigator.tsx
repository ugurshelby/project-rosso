import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { colors, fontSize } from '@/theme/tokens'
import { SocialScreen } from '@/screens/SocialScreen'
import { ChatScreen } from '@/screens/ChatScreen'

/**
 * Keşif+Mesajlar sekmesi bir STACK: liste (Social) → sohbet (Chat).
 * M6 mesaj gönderme (2026-07-27): sohbet satırına dokununca ChatScreen push'lanır.
 * 5 sekme sınırı KORUNUR (design.md §5) — Social hâlâ tek tab, içinde stack
 * (HomeNavigator/RecapNavigator ile aynı desen).
 */
export type SocialStackParams = {
  SocialMain: undefined
  Chat: { conversationId: string; title?: string }
}

const Stack = createNativeStackNavigator<SocialStackParams>()

export function SocialNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.navBg },
        headerTitleStyle: { color: colors.textPrimary, fontSize: fontSize.lg, fontWeight: '700' },
        headerTintColor: colors.accent,
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="SocialMain" component={SocialScreen} options={{ title: 'Keşif' }} />
      <Stack.Screen
        name="Chat"
        component={ChatScreen}
        options={({ route }) => ({ title: route.params?.title ?? 'Sohbet' })}
      />
    </Stack.Navigator>
  )
}
