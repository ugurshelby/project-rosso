'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, X } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { RITUAL_QUESTIONS } from './ritual-questions'
import type { RitualQuestionState } from '@/lib/journey/read'
import type { JourneySurveyYear } from '@/lib/journey/read'
import styles from './journey-ritual.module.css'

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 }

interface JourneyRitualProps {
  /** Veri yeterli yıllar — kullanıcı her soru için burdan bir yıl seçer. */
  availableYears: JourneySurveyYear[]
  /** Ritüelin başlangıç durumu (daha önce cevaplanmış sorular varsa). */
  initialState: RitualQuestionState[]
}

/**
 * Journey ritüeli — tam ekran, zorunlu (plan §1.3). Kilit ikonuna tıklanınca
 * açılır. Kariyer/aşk/kayboluş gibi kategori-sabit sorulara kullanıcı bir yıl
 * seçer (eski yıl-bazlı ankette olduğu gibi bir yıla ÇOK soru sorulması değil,
 * her soruya BİR yıl atanması). 5 soru bitince kilit kalıcı açılır.
 */
export function JourneyRitual({ availableYears, initialState }: JourneyRitualProps) {
  const router = useRouter()
  const reduced = useReducedMotion()
  const [answers, setAnswers] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(initialState.map((s) => [s.questionKey, s.year])),
  )
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Zorunlu tam ekran — sayfa açılınca otomatik geçer (plan §1.3).
  useEffect(() => {
    void containerRef.current?.requestFullscreen().catch(() => {
      // Tarayıcı desteklemiyor/reddetti — sessizce devam et, ritüel yine kullanılabilir.
    })
    return () => {
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    }
  }, [])

  const exitRitual = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    router.push('/recap')
  }, [router])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') exitRitual()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [exitRitual])

  const current = RITUAL_QUESTIONS[step]
  const isLastStep = step === RITUAL_QUESTIONS.length - 1
  const selectedYear = current ? answers[current.key] ?? null : null

  async function saveAnswer(year: number) {
    if (!current) return
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/journey/ritual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ questionKey: current.key, year }),
      })
      if (!res.ok) {
        setError('Kaydedilemedi. Bir kez daha dene.')
        setSaving(false)
        return
      }
      setAnswers((a) => ({ ...a, [current.key]: year }))
      setSaving(false)
      if (isLastStep) {
        setDone(true)
      } else {
        setStep((s) => s + 1)
      }
    } catch {
      setError('Bağlantı sorunu. Bir kez daha dene.')
      setSaving(false)
    }
  }

  function skip() {
    if (isLastStep) {
      setDone(true)
    } else {
      setStep((s) => s + 1)
    }
  }

  if (done) {
    return (
      <div ref={containerRef} className={styles.wrap}>
        <div className={styles.doneBlock}>
          <div className={styles.doneGlow} aria-hidden />
          <div className={styles.doneCheck} aria-hidden>
            <Check size={32} strokeWidth={3} />
          </div>
          <h1 className={styles.doneTitle}>Yolculuğun açıldı.</h1>
          <p className={styles.doneBody}>Artık yıllarını istediğin zaman gezebilirsin.</p>
          <button type="button" className={styles.doneCta} onClick={() => router.push('/journey')}>
            Yolculuğa git →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={containerRef} className={styles.wrap}>
      <button type="button" className={styles.exitBtn} onClick={exitRitual} aria-label="Ritüelden çık">
        <X size={20} strokeWidth={1.75} aria-hidden />
      </button>

      <div className={styles.progressRow} aria-live="polite">
        {RITUAL_QUESTIONS.map((q, i) => (
          <div
            key={q.key}
            className={`${styles.progressDot} ${i <= step ? styles.progressDotOn : ''}`}
          />
        ))}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className={styles.questionBlock}
          initial={reduced ? undefined : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -16 }}
          transition={SPRING}
        >
          <span className={styles.eyebrow}>Soru {step + 1} / {RITUAL_QUESTIONS.length}</span>
          <h1 className={styles.question}>{current?.prompt}</h1>
          <p className={styles.hint}>{current?.hint}</p>

          <div className={styles.yearGrid}>
            {availableYears.map((y) => (
              <button
                key={y.year}
                type="button"
                className={`${styles.yearBtn} ${selectedYear === y.year ? styles.yearBtnOn : ''}`}
                onClick={() => void saveAnswer(y.year)}
                disabled={saving}
                aria-pressed={selectedYear === y.year}
              >
                {y.year}
              </button>
            ))}
          </div>

          {error && <p className={styles.error}>{error}</p>}
          {saving && <p className={styles.saving}>Kaydediliyor…</p>}

          <button type="button" className={styles.skipBtn} onClick={skip} disabled={saving}>
            Geç
          </button>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
