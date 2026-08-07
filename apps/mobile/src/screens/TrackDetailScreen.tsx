/**
 * Şarkı detayı — web `/track/[id]` karşılığı.
 *
 * 🔴 B2: mobilde bu ekran HİÇ YOKTU. Efendim: *"app'te hiçbir şekilde
 *    açılmıyor."* FAZ 1'de **rota + iskelet** kuruluyor; veri bağlama
 *    FAZ 3'te (`lib/catalog`).
 *
 * ⚠ İSKELET: `PreparingState` gösteriyor — sahte veri YOK (§8: "sıfır ≠
 *   bilinmiyor"). Ekran gerçek veriye bağlanana kadar dürüst davranır.
 */

import React from 'react'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { Screen, ScreenScroll, PreparingState } from '@/components/ui'
import type { SharedDetailParams } from '@/navigation/shared-routes'

type Props = NativeStackScreenProps<SharedDetailParams, 'TrackDetail'>

export function TrackDetailScreen({ route }: Props) {
  const { title } = route.params

  return (
    <Screen>
      <ScreenScroll>
        <PreparingState what={title ? `"${title}" detayı` : 'Şarkı detayı'} />
      </ScreenScroll>
    </Screen>
  )
}
