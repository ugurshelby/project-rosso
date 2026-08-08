import { useCallback } from 'react'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { DEFAULT_TAB_BAR_STYLE, HIDDEN_TAB_BAR_STYLE } from '@/navigation/tab-bar-styles'

/**
 * Story / immersive ekranda alt sekme çubuğunu gizler; çıkışta geri getirir.
 * Web `body.recap-stage-open` karşılığı — sızıntı olmaması için blur cleanup şart.
 */
export function useImmersiveTabBar(hidden: boolean) {
  const navigation = useNavigation()

  useFocusEffect(
    useCallback(() => {
      const parent = navigation.getParent()
      if (!parent || !hidden) return

      parent.setOptions({ tabBarStyle: HIDDEN_TAB_BAR_STYLE })
      return () => {
        parent.setOptions({ tabBarStyle: DEFAULT_TAB_BAR_STYLE })
      }
    }, [navigation, hidden]),
  )
}
