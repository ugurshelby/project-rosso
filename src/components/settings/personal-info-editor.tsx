'use client'

import { useCallback, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, Loader2 } from 'lucide-react'
import { AutosaveStatusPill } from '@/components/ui/autosave-status-pill'
import { useAutosave } from '@/lib/hooks/use-autosave'
import { useToast } from '@/components/ui/toast'
import { PROMPTS, TR_CITIES } from '@/lib/social/profile-constants'
import { InterestPicker } from '@/components/social/interest-picker'
import { TrackPromptPicker, type TrackChoice } from '@/components/social/track-prompt-picker'
import {
  updatePersonalInfo,
  setInterests,
  setPrompt,
} from '@/lib/social/profile-edit-actions'
import styles from '@/app/(dashboard)/settings/profile-info/profile-info.module.css'

/**
 * Kişisel bilgiler — adım adım sihirbaz (Playdate deseni):
 * üstte dolan ilerleme çubuğu, her ekranda tek konu, geri (‹) + Atla + Devam.
 *
 * P6 pilot: debounced autosave + FSM pill (autosave-rehberi.md).
 */

/** Prompt cevabı: serbest metin veya (kind='track' ise) seçilmiş şarkı. */
export interface PromptAnswer {
  answer: string
  trackId: string | null
}

interface Props {
  initial: {
    city: string
    university: string
    occupation: string
    interests: string[]
    prompts: Record<string, PromptAnswer>
  }
}

const STEP_TITLES = ['Location', 'About', 'Interests', 'Music questions'] as const
const STEP_COUNT = STEP_TITLES.length

type StepPayload =
  | { step: 0; city: string }
  | { step: 1; university: string; occupation: string }
  | { step: 2; interests: string[] }
  | { step: 3; prompts: Record<string, PromptAnswer> }

async function persistStepPayload(
  payload: StepPayload,
  baselinePrompts: Record<string, PromptAnswer>,
): Promise<{ ok: true } | { ok: false; error?: string }> {
  if (payload.step === 0) {
    const found = TR_CITIES.find((c) => c.city === payload.city)
    const res = await updatePersonalInfo({
      city: payload.city || null,
      country: found?.country ?? (payload.city ? 'TR' : null),
      lat: found?.lat ?? null,
      lon: found?.lon ?? null,
    })
    return res.ok ? { ok: true } : { ok: false, error: res.error }
  }

  if (payload.step === 1) {
    const res = await updatePersonalInfo({
      university: payload.university || null,
      occupation: payload.occupation || null,
    })
    return res.ok ? { ok: true } : { ok: false, error: res.error }
  }

  if (payload.step === 2) {
    const res = await setInterests(payload.interests)
    return res.ok ? { ok: true } : { ok: false, error: res.error }
  }

  for (const p of PROMPTS) {
    const cur = payload.prompts[p.key] ?? { answer: '', trackId: null }
    const orig = baselinePrompts[p.key] ?? { answer: '', trackId: null }
    const unchanged =
      cur.answer.trim() === orig.answer.trim() && cur.trackId === orig.trackId
    if (unchanged) continue
    const res = await setPrompt(p.key, cur.answer, cur.trackId)
    if (!res.ok) return { ok: false, error: res.error }
  }

  return { ok: true }
}

export function PersonalInfoEditor({ initial }: Props) {
  const { toast } = useToast()
  const router = useRouter()

  const [step, setStep] = useState(0)
  const [city, setCity] = useState(initial.city)
  const [university, setUniversity] = useState(initial.university)
  const [occupation, setOccupation] = useState(initial.occupation)
  const [interests, setLocalInterests] = useState<string[]>(initial.interests)
  const [prompts, setPrompts] = useState<Record<string, PromptAnswer>>(initial.prompts)
  const [savedPromptsBaseline, setSavedPromptsBaseline] = useState(initial.prompts)
  const [pending, startTransition] = useTransition()

  const progress = Math.round(((step + 1) / STEP_COUNT) * 100)
  const isLast = step === STEP_COUNT - 1

  const getPayload = useCallback((): StepPayload => {
    if (step === 0) return { step: 0, city }
    if (step === 1) return { step: 1, university, occupation }
    if (step === 2) return { step: 2, interests: [...interests] }
    return { step: 3, prompts }
  }, [step, city, university, occupation, interests, prompts])

  const savePayload = useCallback(
    async (payload: StepPayload) => persistStepPayload(payload, savedPromptsBaseline),
    [savedPromptsBaseline],
  )

  const autosave = useAutosave<StepPayload>({
    debounceMs: 1000,
    resetKey: step,
    getPayload,
    save: savePayload,
    guardNavigation: true,
    queueKey: `rosso:autosave:profile-info:step-${step}`,
    onSaved: () => {
      const payload = getPayload()
      if (payload.step === 3) setSavedPromptsBaseline({ ...payload.prompts })
    },
  })

  function goBack() {
    if (step > 0) {
      startTransition(async () => {
        await autosave.flush()
        setStep((s) => s - 1)
      })
    }
  }

  function finish() {
    startTransition(async () => {
      const result = await autosave.flush()
      if (!result.ok) {
        if (result.error) toast('error', result.error)
        return
      }
      router.push('/profile')
    })
  }

  function advance() {
    if (isLast) finish()
    else setStep((s) => s + 1)
  }

  /** Devam: bekleyen autosave'i yaz, sonra ilerle. Atla → kaydetmeden ilerler. */
  function saveAndAdvance() {
    startTransition(async () => {
      const result = await autosave.flush()
      if (!result.ok) {
        if (result.error) toast('error', result.error)
        return
      }
      advance()
    })
  }

  /** Şarkı seçici → cevabı "Başlık — Sanatçı" olarak yazar, track_id'yi saklar. */
  function setTrackAnswer(key: string, choice: TrackChoice | null) {
    setPrompts((prev) => ({
      ...prev,
      [key]: choice
        ? { answer: `${choice.title} — ${choice.artist}`, trackId: choice.trackId }
        : { answer: '', trackId: null },
    }))
    autosave.scheduleSave()
  }

  /** Kaydedilmiş şarkı cevabını seçici için geri çöz. */
  function trackChoiceOf(key: string): TrackChoice | null {
    const v = prompts[key]
    if (!v?.trackId || !v.answer) return null
    const [title, artist] = v.answer.split(' — ')
    return { trackId: v.trackId, title: title ?? v.answer, artist: artist ?? '' }
  }

  const continueDisabled = pending || autosave.status === 'saving'

  return (
    <div className={styles.wizard}>
      <div className={styles.progressTrack} role="progressbar"
        aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}
        aria-label={`Step ${step + 1} / ${STEP_COUNT}`}>
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>

      <div className={styles.wizardTop}>
        <button type="button" className={styles.backBtn} onClick={goBack}
          disabled={step === 0 || pending} aria-label="Previous step">
          <ChevronLeft size={20} strokeWidth={1.5} />
        </button>
        <span className={styles.stepName}>{STEP_TITLES[step]}</span>
        <div className={styles.wizardTopRight}>
          <AutosaveStatusPill status={autosave.status} errorMessage={autosave.errorMessage} />
          <button type="button" className={styles.skipBtn} onClick={advance} disabled={pending}>
            Atla
          </button>
        </div>
      </div>

      <div className={styles.stepBody}>
        {step === 0 && (
          <>
            <h2 className={styles.stepTitle}>Where do you live?</h2>
            <p className={styles.stepHint}>Şehir, mesafe hesabı için kullanılır — kesin konumun değil.</p>
            <label className={styles.field}>
              <span className={styles.label}>City</span>
              <select name="city"
                className={styles.select}
                value={city}
                onChange={(e) => {
                  setCity(e.target.value)
                  autosave.scheduleSave()
                }}
              >
                <option value="">Not selected</option>
                {TR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
              </select>
            </label>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className={styles.stepTitle}>Tell us a bit about yourself</h2>
            <p className={styles.stepHint}>Shown as small badges on your profile (optional).</p>
            <label className={styles.field}>
              <span className={styles.label}>University</span>
              <input name="university"
                className={styles.input}
                value={university}
                maxLength={120}
                onChange={(e) => {
                  setUniversity(e.target.value)
                  autosave.scheduleSave()
                }}
                placeholder="e.g. METU"
              />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Occupation</span>
              <input name="occupation"
                className={styles.input}
                value={occupation}
                maxLength={120}
                onChange={(e) => {
                  setOccupation(e.target.value)
                  autosave.scheduleSave()
                }}
                placeholder="e.g. Software developer"
              />
            </label>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className={styles.stepTitle}>What do you like?</h2>
            <p className={styles.stepHint}>Browse categories or search. You can pick up to 12.</p>
            <InterestPicker
              selected={interests}
              max={12}
              onChange={(next) => {
                setLocalInterests(next)
                autosave.scheduleSave()
              }}
            />
          </>
        )}

        {step === 3 && (
          <>
            <h2 className={styles.stepTitle}>Icebreakers</h2>
            <p className={styles.stepHint}>Şarkı soruları için dinlediklerinden seç; hepsini doldurmak zorunda değilsin.</p>
            {PROMPTS.map((p) =>
              p.kind === 'track' ? (
                <TrackPromptPicker
                  key={p.key}
                  question={p.question}
                  value={trackChoiceOf(p.key)}
                  onChange={(choice) => setTrackAnswer(p.key, choice)}
                />
              ) : (
                <label key={p.key} className={styles.field}>
                  <span className={styles.label}>{p.question}</span>
                  <input name={`prompt-${p.key}`}
                    className={styles.input}
                    maxLength={200}
                    value={prompts[p.key]?.answer ?? ''}
                    onChange={(e) => {
                      setPrompts((prev) => ({
                        ...prev,
                        [p.key]: { answer: e.target.value, trackId: null },
                      }))
                      autosave.scheduleSave()
                    }}
                    placeholder="Your answer…"
                  />
                </label>
              )
            )}
          </>
        )}
      </div>

      <button
        type="button"
        className={styles.continueBtn}
        onClick={saveAndAdvance}
        disabled={continueDisabled}
      >
        {pending || autosave.status === 'saving' ? (
          <>
            <Loader2 size={16} className={styles.spin} />
            Kaydediliyor…
          </>
        ) : isLast ? (
          'Bitir'
        ) : (
          'Devam'
        )}
      </button>
    </div>
  )
}
