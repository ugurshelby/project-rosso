'use client'

import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { LightDarkToggle } from '@/components/design/light-dark-toggle'

/**
 * Açık/koyu tema değiştirici — design LightDarkToggle + next-themes
 */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  // next-themes SSR mount-guard standardı.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMounted(true), [])

  const isDark = mounted && resolvedTheme === 'dark'
  const label = !mounted
    ? 'Tema yükleniyor...'
    : isDark
      ? 'Açık temaya geç'
      : 'Koyu temaya geç'

  return (
    <LightDarkToggle
      label={label}
      checked={isDark}
      disabled={!mounted}
      onChange={(e) => setTheme(e.target.checked ? 'dark' : 'light')}
    />
  )
}
