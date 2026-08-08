import { useCallback } from 'react'
import { useNavigation } from '@react-navigation/native'

/** Recap sekmesindeki arşiv listesine geçiş (cross-tab deep link). */
export function useRecapArchiveNavigation() {
  const navigation = useNavigation()

  return useCallback(() => {
    const tab = navigation.getParent()
    if (tab) {
      tab.navigate('Recap', { screen: 'RecapList' })
    }
  }, [navigation])
}
