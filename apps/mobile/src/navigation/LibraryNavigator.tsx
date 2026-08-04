import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { PlaylistsScreen } from '@/screens/PlaylistsScreen'
import { PlaylistDetailScreen } from '@/screens/PlaylistDetailScreen'

/**
 * Listeler sekmesi: çalma listeleri (Playlists) → liste detayı (şarkılar).
 * Web `/playlists` ve `/playlists/[id]` karşılığı.
 */
export type LibraryStackParams = {
  PlaylistsMain: undefined
  PlaylistDetail: { playlistId: string; name: string }
}

const Stack = createNativeStackNavigator<LibraryStackParams>()

export function LibraryNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      <Stack.Screen
        name="PlaylistsMain"
        component={PlaylistsScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="PlaylistDetail"
        component={PlaylistDetailScreen}
        options={({ route }) => ({ title: route.params.name })}
      />
    </Stack.Navigator>
  )
}
