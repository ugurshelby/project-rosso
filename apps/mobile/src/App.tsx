import React from 'react'
import { StatusBar } from 'expo-status-bar'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { AuthProvider, useAuth } from '@/lib/auth'
import { queryClient, queryPersistOptions } from '@/lib/query-client'
import { RootNavigator } from '@/navigation/RootNavigator'
import { LoginScreen } from '@/screens/LoginScreen'
import { ErrorBoundary } from '@/components/error-boundary'
import { Loading } from '@/components/ui'
import { colors } from '@/theme/tokens'
import { useAppFonts } from '@/theme/fonts'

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
  /*
   * 🔴 KİMLİK FONTLARI (2026-08-10) — `theme/fonts.ts`.
   *
   * Fontlar hazır olana kadar **hiçbir şey çizilmez**. Sebep FOUT (flash of
   * unstyled text): metin önce sistem fontuyla basılıp sonra kimlik fontuna
   * sıçrarsa, açılış "bozuk" görünür — düzeltmeye çalıştığımız "ikinci sınıf"
   * hissini ilk saniyede yeniden üretirdi.
   *
   * ⚠ Fontlar **pakete gömülü** (ağdan inmiyor), bu yüzden bekleme yalnız
   *   birkaç kare sürer; kullanıcı splash'ın uzadığını fark etmez.
   *
   * ⚠ `error` durumunda BEKLEMEYE DEVAM EDİLMEZ: font yüklenemese bile
   *   uygulama açılmalı (sistem fontuna düşer). Kimlik kaybı, kapalı bir
   *   uygulamadan iyidir.
   */
  const [fontsLoaded, fontError] = useAppFonts()

  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: colors.bg }} />
  }

  return (
    /*
     * 🔴 K3 (2026-08-14) — `GestureHandlerRootView` EN DIŞTA olmak zorunda.
     *
     * ⚠ Bu, sessizce başarısız olan bir kurulum adımıdır: kök view olmadan
     *   `react-native-gesture-handler` jestleri **Android'de hiç çalışmaz**,
     *   ama uygulama açılır, derleme geçer, hata da vermez. Yani `expo
     *   export` ve `expo-doctor` bunu YAKALAYAMAZ — §20.7'nin "doctor temiz
     *   dese bile ayrı ölçülür" dersinin aynı sınıfı.
     *
     * ⚠ `flex: 1` şart; verilmezse kök view sıfır yükseklikte kalır ve tüm
     *   ekran boş görünür.
     */
    <GestureHandlerRootView style={{ flex: 1 }}>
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
    </GestureHandlerRootView>
  )
}
