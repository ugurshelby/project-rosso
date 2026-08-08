/**
 * Tek bir "an" listesi — web `/playlists/mood/[key]` karşılığı.
 *
 * ⚠ İSKELET (FAZ 1): rota kuruldu, içerik FAZ 7'de.
 */

import React from 'react'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { PreparingState, Screen, ScreenScroll } from '@/components/ui'
import type { LibraryStackParams } from '@/navigation/LibraryNavigator'

type Props = NativeStackScreenProps<LibraryStackParams, 'MoodDetail'>

export function MoodDetailScreen({ route }: Props) {
  const { label } = route.params

  return (
    <Screen>
      <ScreenScroll>
        <PreparingState what={label} />
      </ScreenScroll>
    </Screen>
  )
}
