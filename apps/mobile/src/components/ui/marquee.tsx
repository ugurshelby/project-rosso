/**
 * Dikişsiz sonsuz kayan şerit — **FAZ 13.4**.
 *
 * 🔴 Plan: *"Endless loop — web'de var, mobilde yok (otomatik + gesture)."*
 *    Ölçüldü: web `src/components/media/marquee.tsx` iki kopya art arda dizip
 *    `-50%` kaydırıyor; mobilde bu bileşenin karşılığı **hiç yoktu**,
 *    `journey-cover-strip.tsx` yalnız statik bir `ScrollView` çiziyordu.
 *
 * ## Uygulama
 *
 * Web'in deseninin birebir portu: `[...items, ...items]` → tek turda içeriğin
 * **yarısı** kadar kayar, başa döner. Kopya sayesinde dikiş görünmez.
 *
 * ⚠ §11 — animasyon **yalnız `transform`**, `useNativeDriver: true`.
 *   `left`/`marginLeft` animasyonu layout tetikler ve JS köprüsünü meşgul eder.
 *
 * ⚠ **Gesture korunur:** şerit bir `ScrollView` içinde akar; kullanıcı
 *   dokunduğunda animasyon durur, bıraktığında devam eder. Plan *"otomatik +
 *   gesture"* diyor — otomatik akış kullanıcının kontrolünü elinden almaz.
 *
 * ⚠ **reduce-motion**: açıksa animasyon HİÇ başlamaz, şerit statik kalır ve
 *   elle kaydırılabilir. Erişilebilirlik tercihine saygı (§11).
 */

import React, { useEffect, useRef, useState } from 'react'
import { Animated, Easing, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native'
import { useReduceMotion } from './motion'

export function Marquee({
  children,
  /** Bir turun süresi (ms). Web'in 40sn'lik varsayılanıyla aynı his. */
  durationMs = 40000,
  /** İçeriğin bir kopyasının genişliği (px) — kayma mesafesi budur. */
  contentWidth,
  style,
  accessibilityLabel,
}: {
  children: React.ReactNode
  durationMs?: number
  contentWidth: number
  style?: ViewStyle
  accessibilityLabel?: string
}) {
  const reduceMotion = useReduceMotion()
  const [duraklat, setDuraklat] = useState(false)
  /**
   * `useState` başlatıcısı — `useRef(new Animated.Value(0)).current` her
   * render'da yeni bir nesne kurar (ref onu atsa da kurulum maliyeti ödenir).
   * Aynı desen `states.tsx`'teki `Skeleton`'da da var.
   */
  const [kayma] = useState(() => new Animated.Value(0))
  const dongu = useRef<Animated.CompositeAnimation | null>(null)

  useEffect(() => {
    // reduce-motion, duraklatma ya da ölçülemeyen genişlik → animasyon yok.
    if (reduceMotion || duraklat || contentWidth <= 0) {
      dongu.current?.stop()
      return
    }

    kayma.setValue(0)
    const loop = Animated.loop(
      Animated.timing(kayma, {
        toValue: -contentWidth,
        duration: durationMs,
        // Sabit hız — `ease` kullanmak turun başında/sonunda hız değiştirir
        // ve dikişi görünür kılar.
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    )
    dongu.current = loop
    loop.start()
    return () => loop.stop()
  }, [reduceMotion, duraklat, contentWidth, durationMs, kayma])

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={style}
      // Kullanıcı şeride dokununca otomatik akış durur — kontrolü o alır.
      onTouchStart={() => setDuraklat(true)}
      onTouchEnd={() => setDuraklat(false)}
      onTouchCancel={() => setDuraklat(false)}
      accessibilityLabel={accessibilityLabel}
      scrollEventThrottle={16}
    >
      <Animated.View style={[styles.track, { transform: [{ translateX: kayma }] }]}>
        {/* İki kopya: biri ekrandan çıkarken diğeri girer, dikiş görünmez.
            İkinci kopya ekran okuyucudan gizli — aynı içerik iki kez
            okunmamalı (web'de de `aria-hidden`). */}
        <View style={styles.copy}>{children}</View>
        <View style={styles.copy} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {children}
        </View>
      </Animated.View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row' },
  copy: { flexDirection: 'row' },
})
