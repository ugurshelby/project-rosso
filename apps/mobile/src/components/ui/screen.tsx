/**
 * Ekran kabuğu — safe-area + dark zemin + atmosfer.
 *
 * mobil-design.md §6.3: safe area ZORUNLU. §4: atmosfer işaretlenemeyecek
 * kadar zayıf mor ışık; her yöne yayılan accent glow YASAK.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07).
 */

import React from 'react'
import { ScrollView, View, type ViewProps, type ViewStyle } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { space } from '@/theme/tokens'
import { ArtworkAtmosphere, CinematicBackground } from './cinematic'
import { sharedStyles as styles } from './shared-styles'

/**
 * Ekran kabuğu — safe-area + dark zemin + **sinematik atmosfer**.
 *
 * `edges` varsayılanı üst/yanlar; ALT kenar bilerek dışarıda — tab bar zaten
 * kendi safe-area boşluğunu alıyor, iki kez eklenirse çift boşluk olur.
 *
 * ⚠ FAZ 14.2: atmosfer artık `CinematicBackground`'dan geliyor (§19.1 tek
 *   kaynak). Eskiden bu dosyanın kendi `Atmosphere()` fonksiyonu vardı ve
 *   yalnız iki ışık çiziyordu — vignette yoktu, yani zemin hâlâ "düz siyah"
 *   okunuyordu. İki ayrı implementasyon bırakmamak için o fonksiyon silindi.
 *
 * @param artworkUrl Verilirse zemin **içeriğin kapağından** türer (§19.4) —
 *   detay sayfaları için. Kapak yoksa normal atmosfere düşer.
 */
export function Screen({
  children,
  style,
  atmosphere: showAtmosphere = true,
  artworkUrl,
  ...rest
}: ViewProps & { atmosphere?: boolean; artworkUrl?: string | null }) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      {artworkUrl ? (
        <ArtworkAtmosphere url={artworkUrl} />
      ) : showAtmosphere ? (
        <CinematicBackground />
      ) : null}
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
