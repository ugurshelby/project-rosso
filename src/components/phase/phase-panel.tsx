'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { PHASE_CONTENT, CONTENT_VERSION, type PhaseSlide } from '@/content/phases'
import type { Phase } from '@/lib/phase/read'
import styles from './phase-panel.module.css'

/**
 * P0.5 — Faz geçiş bilgilendirme paneli.
 *
 * Desktop: ortada overlay · Mobil: alttan sheet (CSS ile).
 * Erişilebilirlik (plan şartı): focus trap · Esc ile kapatma · overlay tıklaması ·
 * `prefers-reduced-motion` (CSS'te). Panel yalnız görülmemiş faz için açılır;
 * durum `mark_phase_announcement` RPC'siyle yazılır.
 */

interface PhasePanelProps {
  phase: Phase
}

export function PhasePanel({ phase }: PhasePanelProps) {
  const content = PHASE_CONTENT[phase]
  const [open, setOpen] = useState(true)
  const [index, setIndex] = useState(0)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)

  const mark = useCallback(
    async (action: 'seen' | 'snooze' | 'dismiss') => {
      try {
        const supabase = createClient()
        await (
          supabase.rpc as unknown as (
            fn: string,
            args: Record<string, unknown>,
          ) => Promise<unknown>
        )('mark_phase_announcement', {
          p_phase: phase,
          p_action: action,
          p_version: CONTENT_VERSION,
        })
      } catch {
        // Panel kapanışı kullanıcıyı bloklamaz — kayıt tutulamazsa sessiz geç.
      }
    },
    [phase],
  )

  const close = useCallback(
    (action: 'snooze' | 'dismiss') => {
      setOpen(false)
      void mark(action)
    },
    [mark],
  )

  // Açılışta odağı panele al; Esc ile kapat; Tab'ı panel içinde tut (focus trap).
  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()

    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        close('snooze')
        return
      }
      if (e.key !== 'Tab') return

      const root = dialogRef.current
      if (!root) return
      const focusables = root.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  if (!open || !content) return null

  const slides: PhaseSlide[] = content.slides
  const slide = slides[index]
  const isLast = index === slides.length - 1

  return (
    <div
      className={styles.overlay}
      onClick={() => close('snooze')}
      role="presentation"
    >
      <div
        ref={dialogRef}
        className={styles.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="phase-panel-heading"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeRef}
          type="button"
          className={styles.close}
          onClick={() => close('snooze')}
          aria-label="Kapat"
        >
          ×
        </button>

        <p className={styles.eyebrow}>{content.summary}</p>
        <h2 id="phase-panel-heading" className={styles.heading}>
          {content.heading}
        </h2>

        <div className={styles.slide}>
          <h3 className={styles.slideTitle}>{slide.title}</h3>
          <p className={styles.slideBody}>{slide.body}</p>
          {slide.href && slide.cta && (
            <Link href={slide.href} className={styles.slideCta} onClick={() => close('dismiss')}>
              {slide.cta}
            </Link>
          )}
        </div>

        <div className={styles.footer}>
          {slides.length > 1 && (
            <div className={styles.dots} aria-hidden>
              {slides.map((s, i) => (
                <span
                  key={s.title}
                  className={i === index ? styles.dotActive : styles.dot}
                />
              ))}
            </div>
          )}

          <div className={styles.nav}>
            {index > 0 && (
              <button
                type="button"
                className={styles.ghost}
                onClick={() => setIndex((i) => i - 1)}
              >
                Geri
              </button>
            )}
            {isLast ? (
              <button
                type="button"
                className={styles.primary}
                onClick={() => close('dismiss')}
              >
                Anladım
              </button>
            ) : (
              <button
                type="button"
                className={styles.primary}
                onClick={() => setIndex((i) => i + 1)}
              >
                Devam
              </button>
            )}
          </div>
        </div>

        <p className={styles.srOnly} aria-live="polite">
          {slides.length > 1 ? `${index + 1} / ${slides.length}` : ''}
        </p>
      </div>
    </div>
  )
}
