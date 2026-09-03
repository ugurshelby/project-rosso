/**
 * Bento ızgarası — boyut = önem (mobil-design.md §3, %20 pay).
 *
 * Ayarlar sayfası ve Dashboard StatBar burayı kullanır.
 * Web karşılığı: `settings/page.tsx` → `bentoGrid` (2 geniş + 4 link).
 *
 * 🔴 3 EŞİT KART YASAĞI — yapısal olarak uygulanır:
 *    `BentoRow` en fazla **2** çocuk alır. Üç eşit kart yan yana dizmek,
 *    hiyerarşiyi düzleştirir ve "hangisi önemli" sorusunu cevapsız bırakır
 *    (§2.3: Grid kalıbı Rosso'da kullanılmaz, gerekçesi bu).
 *    Üç öğe gerekiyorsa: 1 geniş + 2 dar (iki satır) ya da 2+1.
 */

import React from 'react'
import { StyleSheet, View, type ViewStyle } from 'react-native'
import { space } from '@/theme/tokens'

/**
 * Bento satırı — 1 veya 2 hücre.
 *
 * @param ratio  iki hücrede genişlik oranı:
 *               `'equal'`   → 1:1  (eşdeğer iki metrik)
 *               `'wide-l'`  → 2:1  (soldaki baskın)
 *               `'wide-r'`  → 1:2  (sağdaki baskın)
 */
export function BentoRow({
  children,
  ratio = 'equal',
  style,
}: {
  children: React.ReactNode
  ratio?: 'equal' | 'wide-l' | 'wide-r'
  style?: ViewStyle
}) {
  const cocuklar = React.Children.toArray(children).filter(Boolean)

  if (cocuklar.length === 0) return null

  // Tek çocuk → tam genişlik (hero hücre).
  if (cocuklar.length === 1) {
    return <View style={[styles.row, style]}>{cocuklar[0]}</View>
  }

  if (__DEV__ && cocuklar.length > 2) {
    // Sessizce kırpmak yerine uyar: 3 eşit kart bir TASARIM hatasıdır,
    // düzen hatası değil — geliştirici bunu bilerek çözmeli.
    console.warn(
      '[BentoRow] Takes at most 2 cells (no 3 equal cards, mobil-design.md §3). ' +
        `${cocuklar.length} cells given — extras were not drawn.`,
    )
  }

  const [sol, sag] = cocuklar
  const solFlex = ratio === 'wide-l' ? 2 : 1
  const sagFlex = ratio === 'wide-r' ? 2 : 1

  return (
    <View style={[styles.row, style]}>
      <View style={{ flex: solFlex, minWidth: 0 }}>{sol}</View>
      <View style={{ flex: sagFlex, minWidth: 0 }}>{sag}</View>
    </View>
  )
}

/**
 * Bento kabı — satırları eşit dikey ritimle dizer.
 *
 * ⚠ Kendi başına ızgara ÇİZMEZ; satırları `BentoRow` tanımlar. Bu bilinçli:
 *    otomatik ızgara "hangi kart önemli" kararını koda gömer, oysa o karar
 *    ekranın kendisine ait.
 */
export function BentoGrid({
  children,
  style,
}: {
  children: React.ReactNode
  style?: ViewStyle
}) {
  return <View style={[styles.grid, style]}>{children}</View>
}

const styles = StyleSheet.create({
  grid: { gap: space[3] },
  row: { flexDirection: 'row', gap: space[3] },
})
