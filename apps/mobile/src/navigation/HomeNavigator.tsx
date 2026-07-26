import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { colors, fontSize } from '@/theme/tokens'
import { HomeScreen } from '@/screens/HomeScreen'
import { HistoryScreen } from '@/screens/HistoryScreen'

/**
 * Ana Sayfa sekmesi bir STACK: özet (Home) → Dinleme Geçmişi (History).
 * Efendim kararı (2026-07-26): Dinleme Geçmişi mobilde AYRI SEKME DEĞİL
 * (5 sekme sınırı, design.md §5) — Ana Sayfa'dan push ile açılır.
 */
export type HomeStackParams = {
  HomeMain: undefined
  History: undefined
}

const Stack = createNativeStackNavigator<HomeStackParams>()

export function HomeNavigator() {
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
      <Stack.Screen name="HomeMain" component={HomeScreen} options={{ title: 'Ana Sayfa' }} />
      <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Dinleme Geçmişi' }} />
    </Stack.Navigator>
  )
}
