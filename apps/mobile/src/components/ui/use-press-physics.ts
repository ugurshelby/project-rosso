/**
 * Basma fiziği — her dokunulabilir yüzeyin TEK kaynağı (K2).
 *
 * 🔴 NEDEN VAR (2026-08-14): Basma geri bildirimi projede **üç ayrı yerde,
 *    üç ayrı şekilde** yazılmıştı:
 *
 *    | Yer | Nasıl |
 *    | --- | --- |
 *    | `shared-styles.pressed` | statik `{ opacity:.72, scale:.97 }` |
 *    | `PressableCard` | `Animated.spring(stiffness:420, damping:28, mass:.6)` |
 *    | `tab-bar.pressed` | statik `{ opacity:.72 }` (ölçek YOK) |
 *
 *    Üçü de farklı hissettiriyordu. Efendim'in *"dandik geliyor"* tespitinin
 *    ölçülebilir yarısı buydu: aynı üründe üç ayrı dokunma dili.
 *
 * ## Neden statik stil yetmiyor
 *
 * `Pressable`'ın `({ pressed })` stili iki durum arasında **anlık takas**
 * yapar. `apple-design` §1: geri bildirim *"continuous DURING the
 * interaction"* olmalı; §3: hareket her an **kesilebilir** olmalı ve
 * **mevcut ekran değerinden** başlamalı.
 *
 * Yay bunu doğal olarak yapar: kullanıcı bırakmadan önce tekrar bastığında
 * animasyon bulunduğu yerden hedefe döner — sıçrama olmaz. Statik takasta
 * bu imkânsızdır.
 *
 * ## Neden `Animated`, neden Reanimated değil
 *
 * Reanimated bağımlılıkta var, ama bu iş için gereksiz: `Animated.spring` +
 * `useNativeDriver: true` zaten **UI thread'de** koşar (transform/opacity
 * native driver'a uygun). Reanimated'ın kazandırdığı şey (worklet içinde
 * jest ile senkron okuma) K3'ün — jest katmanının — konusu. Burada onu
 * kullanmak, kazanç getirmeden her dokunulabilir yüzeye worklet maliyeti
 * eklerdi (§1: *"Performans > Hız > … > Tasarım"*).
 */

import { useEffect, useState } from 'react'
import { Animated } from 'react-native'
import { springs, pressScale } from '@/theme/physics'
import { useReduceMotion } from './motion'

export type PressWeight = keyof typeof pressScale

/**
 * Basılabilir yüzey için ölçek animasyonu + `onPressIn`/`onPressOut`
 * işleyicileri döndürür.
 *
 * @param weight Yüzeyin ağırlığı — `card` | `control` | `compact`.
 *   Büyük yüzey az küçülür, küçük yüzey çok (bkz. `pressScale`).
 *
 * @example
 * const bas = usePressPhysics('control')
 * <Pressable {...bas.handlers}>
 *   <Animated.View style={bas.style}>…</Animated.View>
 * </Pressable>
 */
export function usePressPhysics(weight: PressWeight = 'control'): {
  style: { transform: { scale: Animated.AnimatedInterpolation<number> }[] }
  handlers: { onPressIn: () => void; onPressOut: () => void }
  reduceMotion: boolean
} {
  const reduceMotion = useReduceMotion()
  /*
   * ⚠ `useState(() => …)` — `useRef` DEĞİL. İkisi de tek bir örnek üretir,
   *   ama `Animated.Value` render sırasında (stil kurulurken)
   *   `interpolate` ile OKUNUR; `react-hooks/refs` kuralı ref'in render
   *   içinde okunmasını haklı olarak hata sayar. `useState`'in ilk değeri
   *   render'da okunmak üzere tasarlanmıştır ve projenin geri kalanı da
   *   (`cinematic.tsx`, eski `PressableCard`) bu deseni kullanıyor.
   */
  const [deger] = useState(() => new Animated.Value(0))
  /*
   * ⚠ Bileşen sökülürken koşan animasyon durdurulur. Durdurulmazsa
   *   `Animated` sökülmüş bir düğüme yazmayı sürdürür — geliştirme
   *   modunda uyarı, üretimde sızıntı.
   */
  useEffect(() => () => deger.stopAnimation(), [deger])

  const oynat = (hedef: number) => {
    /*
     * Reduce-motion: ölçek animasyonu YOK, ama geri bildirim de yok
     * değil — çağıran taraf `pressed` opaklığına düşer (§14: azaltılmış
     * hareket, geri bildirimsizlik demek DEĞİLDİR).
     */
    if (reduceMotion) return
    /*
     * 🔴 `Animated.spring` hedefe **mevcut değerden** gider — bu, §3'ün
     *    "always animate from the presentation value" kuralının
     *    kendiliğinden karşılanması. Kullanıcı bırakıp hemen tekrar
     *    bastığında yüzey bulunduğu ölçekten iner, 1.0'a sıçrayıp
     *    yeniden inmez.
     */
    Animated.spring(deger, { ...springs.press, toValue: hedef }).start()
  }

  return {
    /** `Animated.View`'a verilecek stil. */
    style: {
      transform: [
        {
          scale: deger.interpolate({
            inputRange: [0, 1],
            outputRange: [1, pressScale[weight]],
          }),
        },
      ],
    },
    /** `Pressable`'a yayılacak işleyiciler. */
    handlers: {
      onPressIn: () => oynat(1),
      onPressOut: () => oynat(0),
    },
    /** Reduce-motion açıkken çağıran opaklığa düşsün diye. */
    reduceMotion,
  }
}
