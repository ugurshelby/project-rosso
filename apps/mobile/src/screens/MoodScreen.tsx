/**
 * Anlar (mood listeleri) — web `/playlists/mood` karşılığı.
 *
 * Web /mood buraya taşındı — Playlists hero'sundan girilir
 *
 * ⚠ İSKELET (FAZ 1): rota kuruldu, içerik FAZ 7'de.
 */

import React from 'react'
import { PreparingState, Screen, ScreenScroll } from '@/components/ui'

export function MoodScreen() {
  return (
    <Screen>
      <ScreenScroll>
        <PreparingState what="Anlar (mood listeleri)" />
      </ScreenScroll>
    </Screen>
  )
}
