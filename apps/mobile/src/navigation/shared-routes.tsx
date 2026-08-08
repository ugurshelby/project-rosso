/**
 * Her sekmeden erişilebilen ORTAK detay rotaları.
 *
 * 🔴 NEDEN VAR (2026-08-07 derin okuma, **B2**):
 *    Mobilde track/artist/album detay ekranı **hiç yoktu**; `HistoryScreen`
 *    ve `PlaylistDetailScreen`'de **0 `onPress`** ölçüldü. Efendim:
 *    *"hem mobil hem web'de hangi şarkının, artistin, albümün üstüne
 *    tıklarsam tıklayayım detay sayfası açılmalı."*
 *
 * **Tasarım kararı:** Bu rotalar TEK bir yere konmaz — her sekme stack'ine
 * eklenir. Sebep: kullanıcı Recap'te bir şarkıya dokunduğunda Recap
 * bağlamında kalmalı, sekme değişmemeli (geri tuşu onu Recap'e döndürsün).
 * Ortak bir "detay sekmesi" olsaydı geri tuşu yanlış yere giderdi.
 *
 * mobil-design.md §2.3: detaylar **stack push** · §2.4: Android donanım geri
 * tuşu her stack ekranında çalışır.
 *
 * ⚠ NEDEN `.map()` DEĞİL, JSX FRAGMENT:
 *    Ekranları diziden `.map()` ile basmak, TypeScript'in `Stack.Screen`
 *    `name` ↔ `component` eşleşmesini daraltmasını engelliyor (birlik tipi
 *    her elemanda çözülemiyor). Açıkça yazmak tip güvenliğini korur —
 *    yanlış parametreyle `navigate()` çağrısı derlemede yakalanır.
 */

import React from 'react'
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'
import { TrackDetailScreen } from '@/screens/TrackDetailScreen'
import { ArtistDetailScreen } from '@/screens/ArtistDetailScreen'
import { AlbumDetailScreen } from '@/screens/AlbumDetailScreen'
import { PublicProfileScreen } from '@/screens/PublicProfileScreen'

/**
 * Ortak detay rotalarının parametreleri.
 *
 * Her sekme stack'inin param tipi bunu `&` ile birleştirir — böylece
 * `navigation.navigate('TrackDetail', …)` her yerden tip güvenli çalışır.
 */
export type SharedDetailParams = {
  /** Şarkı detayı — web `/track/[id]` */
  TrackDetail: { trackId: string; title?: string }
  /** Sanatçı detayı — web `/artist/[name]` */
  ArtistDetail: { artistName: string }
  /** Albüm detayı — web'de track detayı içinden açılır */
  AlbumDetail: { albumName: string; artistName?: string }
  /** Başkasının profili — web `/u/[username]` */
  PublicProfile: { username: string }
}

const opsiyon = (title: string): NativeStackNavigationOptions => ({ title })

/**
 * Ortak detay ekranlarını bir stack'e ekler.
 *
 * Kullanım — navigator içinde doğrudan çağrılır:
 * ```tsx
 * <Stack.Navigator>
 *   …kendi ekranları…
 *   {sharedDetailScreens(Stack)}
 * </Stack.Navigator>
 * ```
 *
 * `Stack` parametre olarak alınır çünkü her navigator kendi tipli
 * `createNativeStackNavigator<XStackParams>()` örneğini kullanır.
 */
export function sharedDetailScreens(Stack: {
  Screen: React.ComponentType<any>
}): React.ReactElement {
  const S = Stack.Screen
  return (
    <>
      <S name="TrackDetail" component={TrackDetailScreen} options={opsiyon('Şarkı')} />
      <S name="ArtistDetail" component={ArtistDetailScreen} options={opsiyon('Sanatçı')} />
      <S name="AlbumDetail" component={AlbumDetailScreen} options={opsiyon('Albüm')} />
      <S name="PublicProfile" component={PublicProfileScreen} options={opsiyon('Profil')} />
    </>
  )
}
