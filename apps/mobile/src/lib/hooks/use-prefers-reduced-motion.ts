import { useEffect, useState } from 'react'
import { AccessibilityInfo } from 'react-native'

/**
 * Sistem "hareketi azalt" ayarı — web `usePrefersReducedMotion` karşılığı.
 * Otomatik story ilerlemesi ve geçiş animasyonları bu ayara saygı gösterir.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    let mounted = true
    AccessibilityInfo.isReduceMotionEnabled().then((v) => {
      if (mounted) setReduced(v)
    })
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced)
    return () => {
      mounted = false
      sub.remove()
    }
  }, [])

  return reduced
}
