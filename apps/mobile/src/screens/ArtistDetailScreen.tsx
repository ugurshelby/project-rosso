/**
 * Sanatçı detayı — web `/artist/[name]` karşılığı.
 *
 * 🔴 B2: mobilde bu ekran HİÇ YOKTU (2026-08-07 ölçümü). FAZ 1'de
 *    **rota + iskelet** kuruluyor; veri bağlama FAZ 3'te.
 *
 * ⚠ İSKELET: `PreparingState` gösteriyor — sahte veri YOK (§8).
 */

import React from 'react'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Screen, ScreenScroll, PreparingState } from '@/components/ui'
import type { SharedDetailParams } from '@/navigation/shared-routes'

type Props = NativeStackScreenProps<SharedDetailParams, 'ArtistDetail'>

export function ArtistDetailScreen({ route }: Props) {
  const { artistName } = route.params

  return (
    <Screen>
      <ScreenScroll>
        <PreparingState what={`${artistName} detayı`} />
      </ScreenScroll>
    </Screen>
  )
}
