import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { colors, fontSize } from '@/theme/tokens'
import { RecapScreen } from '@/screens/RecapScreen'
import { RecapStoryScreen } from '@/screens/RecapStoryScreen'

/**
 * Recap sekmesi bir STACK: liste (arşiv) → story-deck (kart kart).
 * design.md: liste = Dashboard katmanı, story = anlatı katmanı — mobilde
 * aynı sekme içinde push ile geçiş (Instagram/Spotify alışkanlığı).
 */
export type RecapStackParams = {
  RecapList: undefined
  RecapStory: { periodLabel: string }
}

const Stack = createNativeStackNavigator<RecapStackParams>()

export function RecapNavigator() {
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
      <Stack.Screen name="RecapList" component={RecapScreen} options={{ title: 'Recap' }} />
      <Stack.Screen
        name="RecapStory"
        component={RecapStoryScreen}
        options={({ route }) => ({ title: route.params.periodLabel })}
      />
    </Stack.Navigator>
  )
}
