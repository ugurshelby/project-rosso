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
      duration: motion.base,
      delay,
      easing: Easing.out(Easing.cubic),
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
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }],
        },
        style,
      ]}
    >
      {children}
    </Animated.View>
  )
}
