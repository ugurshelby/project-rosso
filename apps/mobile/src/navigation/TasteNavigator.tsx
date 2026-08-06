import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { JourneyImmersiveScreen } from '@/screens/JourneyImmersiveScreen'
import { TasteScreen } from '@/screens/TasteScreen'
import { JourneyYearsScreen } from '@/screens/JourneyYearsScreen'

/**
 * Zevkin sekmesi: kimlik özeti (Taste) → yıl yıl özet / tam immersive journey.
 *
 * Web'de bu ikisi ayrı rotalar (`/taste` ve `/journey`); mobilde 5 sekme
 * sınırı gereği aynı sekmede push ile bağlanır — ikisi de "sen kimsin"
 * sorusunu cevaplıyor, doğal komşular (§5: "Başka ekranla birleşebilir mi?").
 */
export type TasteStackParams = {
  TasteMain: undefined
  JourneyYears: undefined
  JourneyImmersive: undefined
}

const Stack = createNativeStackNavigator<TasteStackParams>()

export function TasteNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen name="TasteMain" component={TasteScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="JourneyYears"
        component={JourneyYearsScreen}
        options={{ title: 'Yıl Yıl Yolculuğun' }}
      />
      <Stack.Screen
        name="JourneyImmersive"
        component={JourneyImmersiveScreen}
        options={{ headerShown: false, animation: 'fade' }}
      />
    </Stack.Navigator>
  )
}
