'use client'

import { usePathname } from 'next/navigation'
import { useLayoutEffect } from 'react'
import styles from './dashboard-shell.module.css'
import { cn } from '@/lib/cn'
import '@/styles/dashboard-atmosphere.css'

/** Journey ve Recap story-deck — içerik tam yükseklik. `/recap` liste sayfası dahil değil. */
function isImmersiveRoute(pathname: string): boolean {
  if (pathname === '/journey') return true
  return pathname.startsWith('/recap/') && pathname.length > '/recap/'.length
}

/** Geniş kapsayıcı (1440px) alan ızgara tabanlı rotalar. */
const GENIS_KAPSAYICI_ROTALARI = [
  '/dashboard',
  '/playlists',
  '/playlists/mood',
  '/playlists/liked',
] as const

function isGenisKapsayiciRoute(pathname: string): boolean {
  return (GENIS_KAPSAYICI_ROTALARI as readonly string[]).includes(pathname)
}

export function DashboardShell({
  children,
}: {
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const immersive = isImmersiveRoute(pathname)
  const genisKapsayici = isGenisKapsayiciRoute(pathname)
  const journeyImmersive = pathname === '/journey'

  useLayoutEffect(() => {
    if (!journeyImmersive) return
    document.body.classList.add('journey-immersive')
    return () => document.body.classList.remove('journey-immersive')
  }, [journeyImmersive])

  return (
    <main
      className={cn(
        styles.main,
        immersive && styles.mainImmersive,
      )}
    >
      {/* Her zaman aynı DOM — immersive'de CSS ile gizlenir (hydration uyumu). */}
      <div className="dash-atmosphere" aria-hidden>
        <div className="dash-atmosphere__accent" />
        <div className="dash-atmosphere__warm" />
        <div className="dash-atmosphere__cool" />
        <div className="dash-atmosphere__vignette" />
      </div>
      <div
        className={cn(
          styles.content,
          immersive && styles.contentImmersive,
          genisKapsayici && styles.contentGenis,
        )}
      >
        {children}
      </div>
    </main>
  )
}
