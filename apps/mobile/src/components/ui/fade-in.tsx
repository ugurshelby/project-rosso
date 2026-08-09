/**
 * Yumuşak giriş animasyonu — §11: yalnız native driver, reduce-motion onurlandırılır.
 *
 * ⚠ `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07). Çağıranlar
 * `@/components/ui` barrel'ından çeker — import yolları değişmedi.
 * Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React, { useEffect, useState } from 'react'
import { Animated, Easing, type ViewStyle } from 'react-native'
import { motion } from '@/theme/tokens'
import { useReduceMotion } from './motion'

/**
 * İçeriğin yumuşak belirmesi — yalnız `opacity` + `translateY` (§8 native driver).
 * Reduce-motion açıksa anında görünür (animasyon yok).
 */
export function FadeIn({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode
  delay?: number
  style?: ViewStyle
}) {
  const reduceMotion = useReduceMotion()
  // Bkz. Skeleton'daki not: `useState` başlatıcısı, `useRef(...).current` değil.
  const [progress] = useState(() => new Animated.Value(0))

  useEffect(() => {
    if (reduceMotion) {
      progress.setValue(1)
      return
    }
    const anim = Animated.timing(progress, {
      toValue: 1,
      /*
       * 🔴 2026-08-10 — SİNEMATİK GİRİŞ. Eski değerler `motion.base` (220ms)
       *    + 8px kayma idi: teknik olarak doğru ama **hissedilmiyordu**.
       *    Bir "fade" ile bir "sahneye giriş" arasındaki fark burada.
       *
       *    Web'in `--duration-slower` (350ms) karşılığına çekildi ve kayma
       *    mesafesi 8 → 14px yapıldı. İkisi birlikte, öğenin ekrana
       *    *yerleştiği* hissini verir — belirip kaybolduğu değil.
       *
       * ⚠ Üst sınır bilinçli: 350ms'in üstü "yavaş uygulama" olarak okunur.
       *   §11 hâlâ geçerli — yalnız `opacity` + `transform`, native driver.
       */
      duration: motion.slow + 50,
      delay,
      // `Easing.out(cubic)` yerine `bezier`: web'in `cubic-bezier(.16,1,.3,1)`
      // eğrisi (dashboard-shell) — hızlı başlar, sonda yumuşakça oturur.
      easing: Easing.bezier(0.16, 1, 0.3, 1),
      useNativeDriver: true,
    })
    anim.start()
    return () => anim.stop()
  }, [progress, delay, reduceMotion])

  return (
    <Animated.View
      style={[
        {
          opacity: progress,
          transform: [
            { translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) },
            /*
             * Hafif ölçek — %2'lik bir yaklaşma. Tek başına fark edilmez ama
             * `translateY` ile birleşince öğe "uzaktan gelip yerleşiyor"
             * gibi okunur; düz kayma daha mekanik durur.
             */
            { scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] }) },
          ],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  )
}
