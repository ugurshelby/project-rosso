'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { Settings, Heart, Music2 } from 'lucide-react'
import { useSidebar } from '@/lib/sidebar-context'
import { useNavMode } from '@/lib/nav-mode-context'
import styles from './dashboard-shell.module.css'
import { cn } from '@/lib/cn'
import '@/styles/dashboard-atmosphere.css'

/** Journey ve Recap story-deck — topBar yok, içerik tam yükseklik. `/recap` liste sayfası dahil değil. */
function isImmersiveRoute(pathname: string): boolean {
  if (pathname === '/journey') return true
  return pathname.startsWith('/recap/') && pathname.length > '/recap/'.length
}

/**
 * Dashboard kabuğu + global üst aksiyon şeridi.
 * Navbar'ımız sidebar olduğu için sayfa-içi sağ üst köşede ince bir aksiyon
 * şeridi durur (Gmail deseni): her sayfada aynı yerde ⚙ Ayarlar. İleride
 * bildirim/arama gibi ikonlar buraya eklenir.
 *
 * Mode switch (2026-07-18, Efendim madde: Date/Music Mode) — yalnız mobilde
 * görünür (desktop sidebar zaten tüm sayfaları gösterir, dokunulmadı).
 * Sağ üstte Ayarlar'ın yanına, hamburger'in (sol üst) simetriği olarak
 * yerleşir — sade, tek dokunuşluk, keşfedilebilir.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar()
  const { mode, setMode } = useNavMode()
  const pathname = usePathname()
  const immersive = isImmersiveRoute(pathname)
  const journeyImmersive = pathname === '/journey'

  useEffect(() => {
    if (!journeyImmersive) return
    document.body.classList.add('journey-immersive')
    return () => document.body.classList.remove('journey-immersive')
  }, [journeyImmersive])

  return (
    <main
      className={cn(
        styles.main,
        collapsed && styles.mainCollapsed,
        immersive && styles.mainImmersive,
      )}
    >
      {/* Her zaman aynı DOM — immersive'de CSS ile gizlenir (hydration uyumu). */}
      <div className="dash-atmosphere" aria-hidden>
        <div className="dash-atmosphere__spot" />
        <div className="dash-atmosphere__accent" />
        <div className="dash-atmosphere__warm" />
        <div className="dash-atmosphere__depth" />
        <div className="dash-atmosphere__vignette" />
      </div>
      <div className={cn(styles.content, immersive && styles.contentImmersive)}>
        {!immersive && (
        <div className={styles.topBar}>
          <div className={styles.modeSwitch} role="group" aria-label="Navigasyon modu">
            <button
              type="button"
              className={cn(styles.modeBtn, mode === 'date' && styles.modeBtnActive)}
              aria-pressed={mode === 'date'}
              aria-label="Date modu"
              onClick={() => setMode('date')}
            >
              <Heart size={15} strokeWidth={1.75} aria-hidden />
            </button>
            <button
              type="button"
              className={cn(styles.modeBtn, mode === 'music' && styles.modeBtnActive)}
              aria-pressed={mode === 'music'}
              aria-label="Music modu"
              onClick={() => setMode('music')}
            >
              <Music2 size={15} strokeWidth={1.75} aria-hidden />
            </button>
          </div>
          <Link href="/settings" className={styles.topAction} aria-label="Ayarlar">
            <Settings size={18} strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        )}
        {children}
      </div>
    </main>
  )
}
