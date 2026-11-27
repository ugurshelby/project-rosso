'use client'

import { useEffect, type RefObject } from 'react'

/**
 * Bölüm viewport'tan çıkarken 0→1 ilerlemesini doğrudan DOM `--p` değişkenine yazar.
 *
 * Sıfır React re-render: kaydırma boyunca `setState` çağrılmaz; tüm alt öğeler
 * `--p` CSS değişkenini GPU compositor katmanında miras alır.
 */
export function useSectionScrollProgress(
  ref: RefObject<HTMLElement | null>,
  disabled: boolean,
): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return

    if (disabled) {
      el.style.setProperty('--p', '0')
      return
    }

    let raf = 0
    let lastWritten = -1

    const sync = () => {
      raf = 0
      const height = el.offsetHeight || 1
      const raw = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / height))
      const eased = raw * (2 - raw)
      if (Math.abs(eased - lastWritten) < 0.0008) return
      lastWritten = eased
      el.style.setProperty('--p', eased.toFixed(4))
    }

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync)
    }

    sync()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
    }
  }, [ref, disabled])
}
