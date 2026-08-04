import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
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
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="RecapList" component={RecapScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="RecapStory"
        component={RecapStoryScreen}
        options={({ route }) => ({ title: route.params.periodLabel })}
      />
    </Stack.Navigator>
  )
}
