'use client'

import { memo, useEffect, useState, useTransition } from 'react'
import type { JourneyYear } from '@/lib/journey/types'
import { useT } from '@/lib/i18n/provider'
import styles from './year-rail.module.css'

interface YearRailProps {
  years: JourneyYear[]
  /** Lenis veya akıcı kaydırma tetikleyicisi. Verilmezse native scrollIntoView kullanılır. */
  onJump?: (id: string) => void
}

/**
 * Sessiz & Optik Yıl Göstergesi — recap-journey-design.md §3.4.
 * Kendi bağımsız IntersectionObserver'ını tutar; yıl atlamalarını Lenis'e bağlar.
 */
export const YearRail = memo(function YearRail({ years, onJump }: YearRailProps) {
  const { t } = useT()
  const [activeId, setActiveId] = useState<string>('companions')
  const [, startTransition] = useTransition()

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.id
            if (id) {
              startTransition(() => {
                setActiveId((prev) => (prev === id ? prev : id))
              })
            }
          }
        })
      },
      {
        root: null,
        rootMargin: '-40% 0px -40% 0px',
        threshold: 0,
      },
    )

    const sections = document.querySelectorAll('[data-journey-section]')
    sections.forEach((sec) => observer.observe(sec))

    return () => observer.disconnect()
  }, [years])

  const scrollToId = (id: string) => {
    if (onJump) {
      onJump(id)
      return
    }
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const items = [
    { id: 'companions', label: t('journey.chapterRail.companionsLabel') },
    ...years.map((y) => ({ id: `year-${y.year}`, label: String(y.year) })),
    { id: 'today', label: t('journey.chapterRail.todayLabel') },
  ]

  const currentLabel = items.find((i) => i.id === activeId)?.label ?? t('journey.chapterRail.fallbackLabel')

  return (
    <>
      {/* Masaüstü: İnce oyuk raylı dikey optik yıl listesi */}
      <nav className={styles.desktopRail} aria-label={t('journey.chapterRail.navAriaLabel')}>
        {items.map((item) => {
          const isActive = activeId === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`${styles.railItem} ${isActive ? styles.railItemActive : ''}`}
              onClick={() => scrollToId(item.id)}
              aria-current={isActive ? 'true' : undefined}
            >
              <span className={styles.railLabel}>{item.label}</span>
              <span className={styles.activeDot} aria-hidden />
            </button>
          )
        })}
      </nav>

      {/* Mobil: Sağ üstte (Recap çıkış hapının karşısında) Tier-2 cam yıl seçici */}
      <div className={styles.mobileRail} role="status" aria-label={t('journey.chapterRail.currentAriaLabel')}>
        <span className={styles.mobileActiveDot} aria-hidden />
        <span className={styles.mobileActiveLabel}>{currentLabel}</span>
        <select
          aria-label={t('journey.chapterRail.jumpAriaLabel')}
          className={styles.mobileYearSelect}
          value={activeId}
          onChange={(e) => scrollToId(e.target.value)}
        >
          {items.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
    </>
  )
})
