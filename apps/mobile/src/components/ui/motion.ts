/**
 * Hareket erişilebilirliği — reduce-motion okuyucusu (§11).
 *
 * ⚠ Bu dosya `ui.tsx`'in bölünmesiyle oluştu (FAZ 0.1, 2026-08-07).
 * Bileşenler `@/components/ui` barrel'ından çekilir — çağıran dosyalar
 * değişmedi. Kurallar: `docs/design/katmanlar/mobil-design.md`.
 */

import React, { useEffect } from 'react'
import { AccessibilityInfo } from 'react-native'

/**
 * Sistemin "hareketi azalt" ayarını okur ve DEĞİŞİMİ dinler.
 *
 * ⚠ Yalnız ilk okuma yetmez: kullanıcı ayarı uygulama açıkken değiştirebilir.
 * Dinlemezsek animasyon, kullanıcı kapattıktan sonra da oynamaya devam eder.
 */
export function useReduceMotion(): boolean {
  const [reduce, setReduce] = React.useState(false)

  useEffect(() => {
    let alive = true
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (alive) setReduce(v)
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce)
    return () => {
      alive = false
      sub.remove()
    }
  }, [])

  return reduce
}
