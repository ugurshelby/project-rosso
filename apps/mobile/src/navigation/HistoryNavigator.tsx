import React from 'react'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import { stackScreenOptions } from '@/navigation/screen-options'
import { sharedDetailScreens, type SharedDetailParams } from '@/navigation/shared-routes'
import { HistoryScreen } from '@/screens/HistoryScreen'

/**
 * **History** sekmesi — bottom-nav'ın 5. sırası (Efendim, 2026-08-07).
 *
 * Web `/gecmis` karşılığı. Eskiden Ana Sayfa stack'inde push ile açılıyordu;
 * artık **kendi sekmesi** — Efendim: *"geçmiş sayfası kendine ait bir sayfayı
 * hak ediyor, yani kalacak."*
 *
 * 🔴 Satırlar TIKLANABİLİR olacak (B2): `HistoryScreen`'de 0 `onPress`
 *    ölçülmüştü. Ortak detay rotaları bu stack'te de kayıtlı.
 */
export type HistoryStackParams = SharedDetailParams & {
  HistoryMain: undefined
}

const Stack = createNativeStackNavigator<HistoryStackParams>()

export function HistoryNavigator() {
  return (
    <Stack.Navigator screenOptions={stackScreenOptions}>
      {/* Ekran kendi başlığını çiziyor — üstte ikinci çubuk gürültü olurdu. */}
      <Stack.Screen name="HistoryMain" component={HistoryScreen} options={{ headerShown: false }} />

      {sharedDetailScreens(Stack)}
    </Stack.Navigator>
  )
}
