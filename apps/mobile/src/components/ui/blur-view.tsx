/**
 * Android-Safe BlurView & Glass Surface — Apple HIG Glass Stack.
 *
 * 🔴 NEDEN BURADA (mobil-design.md §12 & Performance Hardening):
 *    - iOS: Native CoreAnimation blur (`UIBlurEffect`) donanım hızlandırmalı
 *      ve 60/120fps akıcıdır.
 *    - Android: `expo-blur` deneyseldir (RenderEffect / Dimezis). Düşük seviye
 *      GPU'larda veya eski API seviyelerinde render iş parçacığında (render thread)
 *      belirgin kare düşüşlerine (frame drop), titremeye (jitter) veya siyah
 *      kutu grafik bozulmalarına yol açabilir.
 *
 * Bu bileşen Android ortamında temiz, GPU dostu yarı-saydam bir yüzeye (rgba)
 * ve üst ışık vurgusuna (litHighlight sheen) güvenle düşer; desteklenen
 * ortamlarda (iOS) Apple HIG derinlik hissini tam olarak korur.
 */

import React from 'react'
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { BlurView as NativeBlurView, type BlurViewProps, type BlurTint } from 'expo-blur'
import { colors } from '@/theme/tokens'
import { getAndroidGlassFallback } from './blur-fallback'

export { getAndroidGlassFallback } from './blur-fallback'

export interface SafeBlurViewProps extends BlurViewProps {
  /**
   * Android veya fallback modunda kullanılacak özel yüzey rengi.
   * Belirtilmezse `tint`'e göre otomatik belirlenir.
   */
  fallbackColor?: string
  /**
   * Test veya düşük performans modları için platformdan bağımsız fallback zorlama.
   */
  forceFallback?: boolean
  /**
   * Apple HIG cam estetiği için üst kenara ince ışık sheeni ekler (varsayılan: true).
   */
  sheen?: boolean
  /**
   * İsteğe bağlı dış container stili.
   */
  containerStyle?: StyleProp<ViewStyle>
}


/**
 * Apple HIG standartlarında Android korumalı BlurView bileşeni.
 */
export function BlurView({
  intensity = 45,
  tint = 'dark',
  fallbackColor,
  forceFallback = false,
  sheen = true,
  style,
  children,
  ...rest
}: SafeBlurViewProps) {
  const isAndroid = Platform.OS === 'android'
  const shouldUseFallback = forceFallback || isAndroid

  if (shouldUseFallback) {
    const flatStyle = StyleSheet.flatten(style)
    const bg = fallbackColor ?? (flatStyle?.backgroundColor as string | undefined) ?? getAndroidGlassFallback(tint)
    return (
      <View
        style={[
          styles.fallbackBase,
          style,
          { backgroundColor: bg },
        ]}
        {...rest}
      >
        {sheen ? <View pointerEvents="none" style={styles.topSheen} /> : null}
        {children}
      </View>
    )
  }

  return (
    <NativeBlurView
      intensity={intensity}
      tint={tint}
      style={style}
      {...rest}
    >
      {sheen ? <View pointerEvents="none" style={styles.topSheen} /> : null}
      {children}
    </NativeBlurView>
  )
}

/**
 * Semantik alias'lar: SafeBlurView ve GlassSurface
 */
export const SafeBlurView = BlurView
export const GlassSurface = BlurView

const styles = StyleSheet.create({
  fallbackBase: {
    overflow: 'hidden',
  },
  topSheen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: colors.litHighlightStrong,
    opacity: 0.65,
    zIndex: 1,
  },
})
