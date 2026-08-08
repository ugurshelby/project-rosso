/**
 * Ekran kabuğu — safe-area + dark zemin + atmosfer.
 *
 * mobil-design.md §6.3: safe area ZORUNLU. §4: atmosfer işaretlenemeyecek
 * kadar zayıf mor ışık; her yöne yayılan accent glow YASAK.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07).
 */

import React from 'react'
import { ScrollView, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { atmosphere, space } from '@/theme/tokens'
import { sharedStyles as styles } from './shared-styles'

/**
 * Sayfa atmosferi (§4): iki zayıf radyal ışık katmanı.
 *
 * RN'de gerçek `radial-gradient` yok; iki büyük, çok düşük opaklıklı yuvarlak
 * katmanla taklit edilir. `pointerEvents="none"` — dokunmayı yutmaz.
 * Bu SABİT bir yüzeydir (liste içinde değil), maliyeti tek seferliktir.
 */
function Atmosphere() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={[styles.glow, styles.glowTopRight, { backgroundColor: atmosphere.primary }]} />
      <View style={[styles.glow, styles.glowMidLeft, { backgroundColor: atmosphere.secondary }]} />
    </View>
  )
}

/**
 * Ekran kabuğu — safe-area + dark zemin + atmosfer.
 *
 * `edges` varsayılanı üst/yanlar; ALT kenar bilerek dışarıda — tab bar zaten
 * kendi safe-area boşluğunu alıyor, iki kez eklenirse çift boşluk olur.
 */
export function Screen({
  children,
  style,
  atmosphere: showAtmosphere = true,
  ...rest
}: ViewProps & { atmosphere?: boolean }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {showAtmosphere ? <Atmosphere /> : null}
      <View style={[styles.screenInner, style]} {...rest}>
        {children}
      </View>
    </SafeAreaView>
  )
}

/** Kaydırılabilir ekran gövdesi — tab bar için alt boşluğu kendi hesaplar. */
export function ScreenScroll({
  children,
  contentStyle,
  ...rest
}: React.ComponentProps<typeof ScrollView> & { contentStyle?: ViewStyle }) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={[
        styles.scrollContent,
        { paddingBottom: space[16] + insets.bottom },
        contentStyle,
      ]}
      {...rest}
    >
      {children}
    </ScrollView>
  )
}
