'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { Moon, Sun } from 'lucide-react'
import styles from './theme-toggle.module.css'

/**
 * Açık/koyu tema değiştirici — icon button (design.md §5 Icon variant, §6 ikon standardı).
 * Sistem tercihiyle başlar; tıklayınca light↔dark manuel override.
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // next-themes SSR'da temayı bilmez — hydration sonrası göster.
  // Mount-guard pattern'i (next-themes resmi önerisi): istemci-yalnızca durumu
  // işaretler, kademeli render'a yol açmaz. Lint kuralı burada yanlış-pozitif.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  const isDark = resolvedTheme === 'dark'

  return (
    <button
      type="button"
      className={styles.toggle}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
    >
      {mounted ? (
        isDark ? (
          <Sun size={20} aria-hidden />
        ) : (
          <Moon size={20} aria-hidden />
        )
      ) : (
        // hydration öncesi sabit ikon (layout shift önleme)
        <Sun size={20} aria-hidden />
      )}
    </button>
  )
}
