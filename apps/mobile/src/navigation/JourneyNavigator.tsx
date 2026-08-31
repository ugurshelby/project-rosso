import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { JourneyYearsScreen } from '@/screens/JourneyYearsScreen'
import { JourneyImmersiveScreen } from '@/screens/JourneyImmersiveScreen'

/**
 * Kişisel Rosso — 4. sekme Journey (eski Sosyal'in yeri).
 * Recap sekmesinde de Journey durur; bu sekme doğrudan yıla iner.
 */
export type JourneyStackParams = SharedDetailParams & {
  JourneyYears: undefined
  JourneyImmersive: { year?: number } | undefined
}

const Stack = createNativeStackNavigator<JourneyStackParams>()

export function JourneyNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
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
