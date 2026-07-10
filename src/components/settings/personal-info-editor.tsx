'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ChevronLeft, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import { INTERESTS, PROMPTS, TR_CITIES } from '@/lib/social/profile-constants'
import {
  updatePersonalInfo, setInterests, setPrompt,
} from '@/lib/social/profile-edit-actions'
import styles from '@/app/(dashboard)/settings/profile-info/profile-info.module.css'

/**
 * Kişisel bilgiler — adım adım sihirbaz (Playdate deseni):
 * üstte dolan ilerleme çubuğu, her ekranda tek konu, geri (‹) + Atla + Devam.
 * Her adım kaydedilerek ilerler; atlanabilir (hiçbir alan zorunlu değil).
 */

interface Props {
  initial: {
    city: string
    university: string
    occupation: string
    interests: string[]
    prompts: Record<string, string>
  }
}

const STEP_TITLES = ['Konum', 'Hakkında', 'İlgi Alanları', 'Müzik Soruları'] as const
const STEP_COUNT = STEP_TITLES.length

export function PersonalInfoEditor({ initial }: Props) {
  const { toast } = useToast()
  const router = useRouter()

  const [step, setStep] = useState(0)
  const [city, setCity] = useState(initial.city)
  const [university, setUniversity] = useState(initial.university)
  const [occupation, setOccupation] = useState(initial.occupation)
  const [interests, setLocalInterests] = useState<string[]>(initial.interests)
  const [prompts, setPrompts] = useState<Record<string, string>>(initial.prompts)
  const [pending, startTransition] = useTransition()

  const progress = Math.round(((step + 1) / STEP_COUNT) * 100)
  const isLast = step === STEP_COUNT - 1

  function goBack() {
    if (step > 0) setStep((s) => s - 1)
  }

  function finish() {
    toast('success', 'Kişisel bilgilerin kaydedildi.')
    router.push('/profile')
  }

  function advance() {
    if (isLast) finish()
    else setStep((s) => s + 1)
  }

  /** Adımın verisini kaydet, sonra ilerle. Atla → kaydetmeden ilerle. */
  function saveAndAdvance() {
    startTransition(async () => {
      if (step === 0) {
        const found = TR_CITIES.find((c) => c.city === city)
        const res = await updatePersonalInfo({
          city: city || null,
          country: found?.country ?? (city ? 'TR' : null),
          lat: found?.lat ?? null,
          lon: found?.lon ?? null,
        })
        if (!res.ok) { toast('error', res.error); return }
      } else if (step === 1) {
        const res = await updatePersonalInfo({
          university: university || null,
          occupation: occupation || null,
        })
        if (!res.ok) { toast('error', res.error); return }
      } else if (step === 2) {
        const res = await setInterests(interests)
        if (!res.ok) { toast('error', res.error); return }
      } else if (step === 3) {
        for (const p of PROMPTS) {
          const answer = prompts[p.key] ?? ''
          const original = initial.prompts[p.key] ?? ''
          if (answer.trim() === original.trim()) continue
          const res = await setPrompt(p.key, answer)
          if (!res.ok) { toast('error', res.error); return }
        }
      }
      advance()
    })
  }

  function toggleInterest(key: string) {
    setLocalInterests((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key)
        : prev.length < 12 ? [...prev, key] : prev
    )
  }

  return (
    <div className={styles.wizard}>
      {/* İlerleme çubuğu */}
      <div className={styles.progressTrack} role="progressbar"
        aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}
        aria-label={`Adım ${step + 1} / ${STEP_COUNT}`}>
        <div className={styles.progressFill} style={{ width: `${progress}%` }} />
      </div>

      {/* Üst çubuk: geri + adım adı + atla */}
      <div className={styles.wizardTop}>
        <button type="button" className={styles.backBtn} onClick={goBack}
          disabled={step === 0 || pending} aria-label="Önceki adım">
          <ChevronLeft size={20} strokeWidth={1.5} />
        </button>
        <span className={styles.stepName}>{STEP_TITLES[step]}</span>
        <button type="button" className={styles.skipBtn} onClick={advance} disabled={pending}>
          Atla
        </button>
      </div>

      <div className={styles.stepBody}>
        {step === 0 && (
          <>
            <h2 className={styles.stepTitle}>Nerede yaşıyorsun?</h2>
            <p className={styles.stepHint}>Şehir, mesafe hesabı için kullanılır — kesin konumun değil.</p>
            <label className={styles.field}>
              <span className={styles.label}>Şehir</span>
              <select className={styles.select} value={city} onChange={(e) => setCity(e.target.value)}>
                <option value="">Seçilmedi</option>
                {TR_CITIES.map((c) => <option key={c.city} value={c.city}>{c.city}</option>)}
              </select>
            </label>
          </>
        )}

        {step === 1 && (
          <>
            <h2 className={styles.stepTitle}>Biraz kendinden bahset</h2>
            <p className={styles.stepHint}>Profilinde küçük birer rozet olarak görünür (opsiyonel).</p>
            <label className={styles.field}>
              <span className={styles.label}>Üniversite</span>
              <input className={styles.input} value={university} maxLength={120}
                onChange={(e) => setUniversity(e.target.value)} placeholder="örn. ODTÜ" />
            </label>
            <label className={styles.field}>
              <span className={styles.label}>Meslek</span>
              <input className={styles.input} value={occupation} maxLength={120}
                onChange={(e) => setOccupation(e.target.value)} placeholder="örn. Yazılım geliştirici" />
            </label>
          </>
        )}

        {step === 2 && (
          <>
            <h2 className={styles.stepTitle}>Nelerden hoşlanırsın?</h2>
            <p className={styles.stepHint}>En fazla 12 seçebilirsin. <span className={styles.count}>{interests.length}/12</span></p>
            <div className={styles.chips}>
              {INTERESTS.map((it) => {
                const active = interests.includes(it.key)
                return (
                  <button key={it.key} type="button"
                    className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                    onClick={() => toggleInterest(it.key)} aria-pressed={active}>
                    {it.emoji} {it.label}{active && <Check size={13} strokeWidth={2} />}
                  </button>
                )
              })}
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h2 className={styles.stepTitle}>Buz kırıcılar</h2>
            <p className={styles.stepHint}>Kısa cevaplar profilini kişiselleştirir — hepsini doldurmak zorunda değilsin.</p>
            {PROMPTS.map((p) => (
              <label key={p.key} className={styles.field}>
                <span className={styles.label}>{p.question}</span>
                <input className={styles.input} maxLength={200}
                  value={prompts[p.key] ?? ''}
                  onChange={(e) => setPrompts((prev) => ({ ...prev, [p.key]: e.target.value }))}
                  placeholder="Cevabın…" />
              </label>
            ))}
          </>
        )}
      </div>

      <button type="button" className={styles.continueBtn} onClick={saveAndAdvance} disabled={pending}>
        {pending ? <><Loader2 size={16} className={styles.spin} /> Kaydediliyor…</>
          : isLast ? 'Bitir' : 'Devam'}
      </button>
    </div>
  )
}
