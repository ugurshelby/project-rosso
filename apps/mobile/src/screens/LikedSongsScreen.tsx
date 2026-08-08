/**
 * Beğenilen şarkılar — web `/playlists/liked` karşılığı.
 *
 * Kendi içinde sekmeli (web ile aynı)
 *
 * ⚠ İSKELET (FAZ 1): rota kuruldu, içerik FAZ 7'de.
 */

import React from 'react'
import { PreparingState, Screen, ScreenScroll } from '@/components/ui'

export function LikedSongsScreen() {
  return (
    <Screen>
      <ScreenScroll>
        <PreparingState what="Beğenilen şarkılar" />
      </ScreenScroll>
    </Screen>
  )
}
