'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import {
  MAX_CHOICES,
  MILESTONE_QUESTIONS,
  type MilestoneAnswers,
} from './milestones-data'
import styles from './milestones-survey.module.css'

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 }

interface MilestonesSurveyProps {
  /** Anketin ait olduğu YIL. Cevap bu yıla kaydedilir (0069: yıl bazlı anket). */
  year: number
  periodLabel: string
  index: number
  total: number
  onComplete?: () => void
}

/**
 * MILESTONES anketi — ÇOKLU SEÇİM (2026-07-12).
 *
 * Eskiden tek seçimdi ve seçenek tıklanınca ANINDA sonraki soruya geçiyordu.
 * Artık kullanıcı 1-2 seçim yapıp "Devam" diyor — çünkü bir yıl hem "kaotik"
 * hem "arayış içinde" olabilir (Efendim: "kendime yakın tam cevabı bulamadım").
 */
export function MilestonesSurvey({
  year,
  periodLabel,
  index,
  total,
  onComplete,
}: MilestonesSurveyProps) {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Partial<MilestoneAnswers>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const current = MILESTONE_QUESTIONS[step]!
  const isLastStep = step === MILESTONE_QUESTIONS.length - 1
  const selected = answers[current.field] ?? []

  async function submitAll(finalAnswers: MilestoneAnswers) {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/journey/milestones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ year, ...finalAnswers }),
      })
      if (!res.ok) {
        setError('Kaydedilemedi. Bir kez daha dene.')
        setSaving(false)
        return
      }
      setSaved(true)
      onComplete?.()
    } catch {
      setError('Bağlantı sorunu. Bir kez daha dene.')
      setSaving(false)
    }
  }

  /** Seçeneği aç/kapa. Sınıra dayanmışken yeni seçim EN ESKİSİNİ düşürür. */
  function toggle(value: string) {
    if (saving || saved) return
    const cur = answers[current.field] ?? []
    let next: string[]
    if (cur.includes(value)) {
      next = cur.filter((v) => v !== value)
    } else if (cur.length >= MAX_CHOICES) {
      // Sessizce yok saymak yerine en eskiyi düşür — kullanıcı tıkladığında bir
      // şeyin OLMASINI bekler. "Hiçbir şey olmadı" en kötü geri bildirimdir.
      next = [...cur.slice(1), value]
    } else {
      next = [...cur, value]
    }
    setAnswers({ ...answers, [current.field]: next })
  }

  function handleNext() {
    if (selected.length === 0 || saving) return
    if (isLastStep) {
      void submitAll(answers as MilestoneAnswers)
      return
    }
    setStep((s) => s + 1)
  }

  function handleBack() {
    if (step > 0 && !saving) setStep((s) => s - 1)
  }

  if (saved) {
    return (
      <div className={styles.cardShell}>
        <div className={styles.cardContent}>
          <span className={styles.eyebrow}>YOLCULUK · {periodLabel.toUpperCase()}</span>
          <div className={styles.doneBlock}>
            <div className={styles.doneGlow} aria-hidden />
            <div className={styles.doneCheck} aria-hidden>
              <Check size={30} strokeWidth={3} />
            </div>
            <p className={styles.doneTitle}>Not alındı.</p>
            <p className={styles.doneBody}>
              {year} için cevapların yolculuğuna eklendi.
            </p>
          </div>
          <div className={styles.footer}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={styles.badge}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.cardShell}>
      <div className={styles.cardContent}>
        <span className={styles.eyebrow}>YOLCULUK · {periodLabel.toUpperCase()}</span>

        <div className={styles.progressRow}>
          <span className={styles.progressLabel}>
            Soru {step + 1} / {MILESTONE_QUESTIONS.length}
          </span>
          {step > 0 && (
            <button
              type="button"
              className={styles.backBtn}
              onClick={handleBack}
              disabled={saving}
            >
              ← Geri
            </button>
          )}
        </div>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            className={styles.questionBlock}
            initial={reduced ? undefined : { opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -24 }}
            transition={SPRING}
          >
            <h2 className={styles.question}>{current.question}</h2>
            <p className={styles.hint}>{current.hint}</p>
            <div className={styles.options}>
              {current.options.map((opt) => {
                const on = selected.includes(opt.value)
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={styles.optionBtn}
                    disabled={saving}
                    onClick={() => toggle(opt.value)}
                    aria-pressed={on}
                  >
                    <span className={styles.optionCheck} aria-hidden>
                      {on && <Check size={14} strokeWidth={3} />}
                    </span>
                    {opt.label}
                  </button>
                )
              })}
            </div>
          </motion.div>
        </AnimatePresence>

        <button
          type="button"
          className={styles.nextBtn}
          onClick={handleNext}
          disabled={selected.length === 0 || saving}
        >
          {isLastStep ? 'Tamamla' : 'Devam'}
        </button>

        {error && <p className={styles.error}>{error}</p>}
        {saving && <p className={styles.saving}>Kaydediliyor…</p>}

        <div className={styles.footer}>
          <span className={styles.rossoMark}>ROSSO</span>
          <span className={styles.badge}>
            {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
          </span>
        </div>
      </div>
    </div>
  )
}
