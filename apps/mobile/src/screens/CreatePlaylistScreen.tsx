/**
 * Playlist oluştur + otomasyonlar — web `/playlists/create` karşılığı.
 *
 * Üstte manuel oluşturma, altta otomasyon kartları (Efendim kararı)
 *
 * ⚠ İSKELET (FAZ 1): rota kuruldu, içerik FAZ 7'de.
 */

import React from 'react'
import { PreparingState, Screen, ScreenScroll } from '@/components/ui'

export function CreatePlaylistScreen() {
  return (
    <Screen>
      <ScreenScroll>
        <PreparingState what="Playlist oluştur + otomasyonlar" />
      </ScreenScroll>
    </Screen>
  )
}
