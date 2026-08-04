import React from 'react'
import { StatusBar } from 'expo-status-bar'
import { View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider, useAuth } from '@/lib/auth'
import { RootNavigator } from '@/navigation/RootNavigator'
import { LoginScreen } from '@/screens/LoginScreen'
import { ErrorBoundary } from '@/components/error-boundary'
import { Loading } from '@/components/ui'
import { colors } from '@/theme/tokens'

/**
 * Uygulama kökü — sağlayıcı zinciri + auth gate.
 *
 * design.md §10 cache: QueryClient tüm sorguları önbellekler (staleTime hook'larda).
 * Ağ koparsa TanStack Query son başarılı veriyi tutar → offline'da boş ekran değil.
 */

// Cache mimarinin parçası (§10): makul gcTime, arka planda az yenileme (mobil ağ tasarrufu).
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      gcTime: 24 * 60 * 60 * 1000, // 24 saat cache tut (offline erişim)
      /**
       * Ağ hatasında 2 kez daha dene, ARTAN bekleme ile.
       *
       * ⚠ Sabit/agresif retry mobilde zararlıdır: kopuk ağda istekler arka
       * arkaya gider, pil ve veri harcar, kullanıcı yine hata görür. Üstel
       * geri çekilme (1s → 2s, tavan 5s) geçici kopmayı kurtarır, kalıcı
       * kopmada ısrar etmez.
       */
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 5000),
      refetchOnWindowFocus: false,
      /**
       * Ağ geri gelince tazele — mobilde kullanıcı uygulamayı saatlerce açık
       * bırakır; tünelden çıkınca bayat veri görmemeli.
       */
      refetchOnReconnect: true,
    },
    mutations: {
      // Yazma işlemleri tekrar denenmez: çift gönderim riski (mesaj vb.).
      retry: 0,
    },
  },
})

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
    /**
     * ErrorBoundary EN DIŞTA: sağlayıcıların kendisi de hata fırlatabilir
     * (örn. supabase.ts env guard'ı). İçeriye koyarsak o hatayı yakalayamaz
     * ve kullanıcı yine beyaz ekran görür.
     */
    <ErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <StatusBar style="light" />
            <Gate />
          </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  )
}
