import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { PlaylistsScreen } from '@/screens/PlaylistsScreen'
import { PlaylistDetailScreen } from '@/screens/PlaylistDetailScreen'
import { CreatePlaylistScreen } from '@/screens/CreatePlaylistScreen'
import { MoodScreen } from '@/screens/MoodScreen'
import { MoodDetailScreen } from '@/screens/MoodDetailScreen'
import { LikedSongsScreen } from '@/screens/LikedSongsScreen'

/**
 * **Playlists** sekmesi — bottom-nav'ın 1. sırası (Efendim, 2026-08-07).
 *
 * Hero'da 3 kart, üçü de **ayrı rota**:
 *   `Create` → manuel oluşturma + otomasyonlar (web `/playlists/create`)
 *   `Mood`   → anlar (web `/mood` buraya TAŞINDI)
 *   `Liked`  → beğenilen şarkılar (web `/playlists/liked`)
 *
 * ⚠ Otomasyonlar Ayarlar'dan ÇIKTI, `Create` içine girdi — web'de de aynı
 *   değişiklik yapılacak (Faz 2.3). İki yerden aynı sayfaya girilmesin.
 */
export type LibraryStackParams = SharedDetailParams & {
  PlaylistsMain: undefined
  PlaylistDetail: { playlistId: string; name: string }
  CreatePlaylist: undefined
  Mood: undefined
  MoodDetail: { moodKey: string; label: string }
  LikedSongs: undefined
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

      {/* Hero'nun 3 kartı */}
      <Stack.Screen
        name="CreatePlaylist"
        component={CreatePlaylistScreen}
        options={{ title: 'Playlist oluştur' }}
      />
      <Stack.Screen name="Mood" component={MoodScreen} options={{ title: 'Anlar' }} />
      <Stack.Screen
        name="MoodDetail"
        component={MoodDetailScreen}
        options={({ route }) => ({ title: route.params.label })}
      />
      <Stack.Screen
        name="LikedSongs"
        component={LikedSongsScreen}
        options={{ title: 'Beğenilen Şarkılar' }}
      />

      {/* Ortak detaylar — şarkı/sanatçı/albüm/profil (B2) */}
      {sharedDetailScreens(Stack)}
    </Stack.Navigator>
  )
}
