'use client'

import { useState } from 'react'
import { Check } from 'lucide-react'
import { motion, AnimatePresence, useReducedMotion } from 'motion/react'
import { MILESTONE_QUESTIONS, type MilestoneAnswers, type MilestoneField } from './milestones-data'
import styles from './milestones-survey.module.css'

const SPRING = { type: 'spring' as const, stiffness: 380, damping: 34 }

interface MilestonesSurveyProps {
  periodLabel: string
  index: number
  total: number
  onComplete?: () => void
}

export function MilestonesSurvey({ periodLabel, index, total, onComplete }: MilestonesSurveyProps) {
  const reduced = useReducedMotion()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Partial<MilestoneAnswers>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const current = MILESTONE_QUESTIONS[step]
  const isLastStep = step === MILESTONE_QUESTIONS.length - 1

  async function submitAll(finalAnswers: MilestoneAnswers) {
    setSaving(true)
    setError(null)
    try {
      const res = await fetch('/api/journey/milestones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finalAnswers),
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

  function handleSelect(value: string) {
    if (!current || saving || saved) return
    const field = current.field
    const next = { ...answers, [field]: value }

    if (isLastStep) {
      void submitAll(next as MilestoneAnswers)
      return
    }

    setAnswers(next)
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
              Cevapların yolculuğuna eklendi. İstersen recap&apos;lerini izlemeye devam edebilirsin.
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
            <button type="button" className={styles.backBtn} onClick={handleBack} disabled={saving}>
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
            <h2 className={styles.question}>{current?.question}</h2>
            <div className={styles.options}>
              {current?.options.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={styles.optionBtn}
                  disabled={saving}
                  onClick={() => handleSelect(opt.value)}
                  aria-pressed={answers[current.field as MilestoneField] === opt.value}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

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
