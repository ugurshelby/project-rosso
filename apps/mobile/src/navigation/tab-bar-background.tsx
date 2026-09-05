/**
 * Alt sekme çubuğunun zemini — **cam yüzey** (§12).
 *
 * 🔴 NEDEN (2026-08-10): Tab bar düz opak `navBg` idi. mobil-design.md §12
 *    *"blur YALNIZ sabit yüzeylerde meşru"* diyor ve tab bar tam olarak öyle
 *    bir yüzey — ama meşru olan tek yerde kullanılmıyordu. Sonuç: içerik
 *    çubuğun altında **kesiliyordu**, akmıyordu; ekran "iki ayrı parça" gibi
 *    okunuyordu. Sinematik his tam da bu süreklilikten doğar.
 *
 * ## Neden `expo-blur`, neden yarı saydam renk değil
 *
 * Yarı saydam bir `backgroundColor` altındaki içeriği **olduğu gibi** gösterir;
 * metin metnin üstünde okunur ve karmaşa olur. Blur, altındakini *varlığıyla*
 * hissettirip *okunmaz* hâle getirir — derinlik ipucu verir, gürültü vermez
 * (premium-design-philosophy §3, "Glass Stack": Katman 2 = 20px blur).
 *
 * ⚠ **Performans:** blur sabit bir yüzeyde tek seferlik maliyet. §13'ün
 *   *"liste içinde blur YASAK"* kuralı burada geçerli değil — bu bir liste
 *   satırı değil, ekranın kabuğu.
 *
 * ⚠ **Android düşüşü:** `expo-blur` Android'de daha pahalı ve bazı eski
 *   cihazlarda siyah kutuya düşebiliyor. Bu yüzden blur'un ÜSTÜNE her zaman
 *   yarı opak bir taban konuyor: blur çalışmazsa bile çubuk okunur kalır,
 *   asla saydam/boş görünmez.
 */

import React from 'react'
import { Platform, StyleSheet, View } from 'react-native'
import { BlurView } from '@/components/ui'
import { LinearGradient } from 'expo-linear-gradient'
import { colors } from '@/theme/tokens'

export function TabBarBackground() {
  return (
    <View style={StyleSheet.absoluteFill}>
      <BlurView
        intensity={Platform.OS === 'ios' ? 40 : 24}
        tint="dark"
        style={StyleSheet.absoluteFill}
      />
      {/*
        Taban: blur'un altındaki içerik çubuğu "yıkamasın" diye. iOS'ta blur
        güçlü olduğu için daha ince, Android'de blur zayıf olduğu için daha
        kalın — iki platformda da aynı okunurluk.
      */}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: Platform.OS === 'ios' ? 'rgba(12,11,19,0.62)' : 'rgba(12,11,19,0.86)' },
        ]}
      />
      {/*
        Üst kenar ışığı — §19.2 "ışık üstten gelir". Çubuğun içeriğe bakan
        kenarını işaretler; sert bir `borderTop` çizgisinden daha yumuşak.
      */}
      <LinearGradient
        colors={[colors.litHighlight, 'transparent']}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topLight}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  topLight: { position: 'absolute', top: 0, left: 0, right: 0, height: 2 },
})
