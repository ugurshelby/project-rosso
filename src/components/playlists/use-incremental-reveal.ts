'use client'

/**
 * FAZ PERF-P1 (2026-07-24): /playlists sanallaştırma yerine "kademeli görünürlük".
 *
 * Neden react-window DEĞİL: grid `auto-fill` + responsive kolon (2/3/auto-fill)
 * kullanıyor. Windowing kütüphaneleri sabit satır yüksekliği/kolon sayısı
 * varsayar → mevcut düzeni bozar (§1.7: en basit çalışan hâl, düzene dokunma).
 *
 * Bu hook: ilk `initial` kartı hemen render eder, kullanıcı listenin sonuna
 * yaklaşınca (sentinel görünür olunca) `step` kadar daha açar. Ölçülen sorun
 * ilk yükte 104 kartın hydrate edilmesiydi (TBT 10.4s) — ilk parti ~24'e
 * inince ana thread kilidi çözülür, DOM ağırlığı scroll'a yayılır.
 *
 * Arama/sıralama değişince liste referansı değişir → sayaç başa döner.
 */
import { useEffect, useRef, useState } from 'react'

interface Options {
  /** Toplam eleman sayısı. */
  total: number
  /** İlk yükte render edilecek kart sayısı. */
  initial?: number
  /** Her genişletmede eklenecek kart sayısı. */
  step?: number
  /**
   * Görünüm kimliği (ör. 'grid' / 'list'). Değişince sayaç başa döner.
   * Toplam sayı aynı kaldığı için tek başına `total` bunu yakalamaz: ızgaradan
   * listeye geçince satır yüksekliği değişir, aynı sayaçla ekran ya boş kalır
   * ya taşar. Sentinel de yeniden konumlanmalı.
   */
  resetKey?: string
}

export function useIncrementalReveal({ total, initial = 24, step = 24, resetKey = '' }: Options) {
  const [count, setCount] = useState(() => Math.min(initial, total))
  const sentinelRef = useRef<HTMLDivElement | null>(null)

  // Liste boyutu veya görünüm değişince (arama/sıralama/grid↔liste) sayacı sıfırla.
  useEffect(() => {
    setCount(Math.min(initial, total)) // eslint-disable-line react-hooks/set-state-in-effect
  }, [total, initial, resetKey])

  useEffect(() => {
    if (count >= total) return
    const node = sentinelRef.current
    if (!node) return

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setCount((prev) => Math.min(prev + step, total))
        }
      },
      // 400px önceden yükle: kullanıcı boş alan görmeden kartlar hazır olsun.
      { rootMargin: '400px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [count, total, step])

  const hasMore = count < total
  return { count, hasMore, sentinelRef }
}
