import React from 'react'
import { StyleSheet, View } from 'react-native'
import NetInfo from '@react-native-community/netinfo'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Text } from '@/components/ui'
import { colors, space } from '@/theme/tokens'

function isOfflineState(
  isConnected: boolean | null,
  isInternetReachable: boolean | null,
): boolean {
  if (isConnected === false) return true
  if (isConnected === true && isInternetReachable === false) return true
  return false
}

/**
 * Bağlantı yoksa ince şerit — cache'ten gösterim devam eder (M7).
 */
export function OfflineBanner() {
  const insets = useSafeAreaInsets()
  const [offline, setOffline] = React.useState(false)

  React.useEffect(() => {
    void NetInfo.fetch().then((state) => {
      setOffline(isOfflineState(state.isConnected, state.isInternetReachable))
    })

    const sub = NetInfo.addEventListener((state) => {
      setOffline(isOfflineState(state.isConnected, state.isInternetReachable))
    })
    return () => sub()
  }, [])

  if (!offline) return null

  return (
    <View
      style={[styles.banner, { paddingTop: Math.max(insets.top, space[2]) }]}
      accessibilityLiveRegion="polite"
    >
      <Text variant="label" color={colors.textPrimary}>
        Bağlantı yok — son kayıtlı veriler gösteriliyor
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.accentSubtle,
    paddingBottom: space[2],
    paddingHorizontal: space[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
})
