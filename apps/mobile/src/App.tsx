import React from 'react'
import { StatusBar } from 'expo-status-bar'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { AuthProvider, useAuth } from '@/lib/auth'
import { queryClient, queryPersistOptions } from '@/lib/query-client'
import { RootNavigator } from '@/navigation/RootNavigator'
import { LoginScreen } from '@/screens/LoginScreen'
import { ErrorBoundary } from '@/components/error-boundary'
import { Loading } from '@/components/ui'
import { colors } from '@/theme/tokens'

/**
 * Uygulama kökü — sağlayıcı zinciri + auth gate.
 *
 * M7: AsyncStorage kalıcı cache (token SecureStore'da kalır).
 * Ağ koparsa offlineFirst + son başarılı veri gösterilir.
 */

function Gate() {
  const { session, loading } = useAuth()

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <Loading />
      </View>
    )
  }

  return session ? <RootNavigator /> : <LoginScreen />
}

export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={queryPersistOptions}
        >
          <AuthProvider>
            <StatusBar style="light" />
            <Gate />
          </AuthProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  )
}
