'use client'

import { useState, useTransition } from 'react'
import { Check, Loader2 } from 'lucide-react'
import { useToast } from '@/components/ui/toast'
import {
  INTERESTS, PROMPTS, TR_CITIES,
} from '@/lib/social/profile-constants'
import {
  updatePersonalInfo, setInterests, setPrompt,
} from '@/lib/social/profile-edit-actions'
import styles from '@/app/(dashboard)/settings/profile-info/profile-info.module.css'

interface Props {
  initial: {
    city: string
    university: string
    occupation: string
    interests: string[]
    prompts: Record<string, string>
  }
}

export function PersonalInfoEditor({ initial }: Props) {
  const { toast } = useToast()
  const [city, setCity] = useState(initial.city)
  const [university, setUniversity] = useState(initial.university)
  const [occupation, setOccupation] = useState(initial.occupation)
  const [interests, setLocalInterests] = useState<string[]>(initial.interests)
  const [prompts, setPrompts] = useState<Record<string, string>>(initial.prompts)
  const [pending, startTransition] = useTransition()

  function saveInfo() {
    const found = TR_CITIES.find((c) => c.city === city)
    startTransition(async () => {
      const res = await updatePersonalInfo({
        city: city || null,
        country: found?.country ?? (city ? 'TR' : null),
        lat: found?.lat ?? null,
        lon: found?.lon ?? null,
        university: university || null,
        occupation: occupation || null,
      })
      toast(res.ok ? 'success' : 'error', res.ok ? 'Bilgiler kaydedildi.' : res.error)
    })
  }

  function toggleInterest(key: string) {
    const next = interests.includes(key)
      ? interests.filter((k) => k !== key)
      : interests.length < 12 ? [...interests, key] : interests
    setLocalInterests(next)
    startTransition(async () => {
      const res = await setInterests(next)
      if (!res.ok) toast('error', res.error)
    })
  }

  function savePrompt(key: string) {
    startTransition(async () => {
      const res = await setPrompt(key, prompts[key] ?? '')
      toast(res.ok ? 'success' : 'error', res.ok ? 'Kaydedildi.' : res.error)
    })
  }

  return (
    <div className={styles.editor}>
      {/* Konum */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Konum</h2>
        <label className={styles.field}>
          <span className={styles.label}>Şehir</span>
          <select className={styles.select} value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">Seçilmedi</option>
            {TR_CITIES.map((c) => (
              <option key={c.city} value={c.city}>{c.city}</option>
            ))}
          </select>
        </label>
        <p className={styles.hint}>Şehir, mesafe hesabı için kullanılır (kesin konum değil).</p>
      </section>

      {/* Üniversite / Meslek */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Hakkında</h2>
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
        <button type="button" className={styles.saveBtn} onClick={saveInfo} disabled={pending}>
          {pending ? <><Loader2 size={15} className={styles.spin} /> Kaydediliyor…</> : 'Kaydet'}
        </button>
      </section>

      {/* İlgi alanları */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>İlgi Alanları <span className={styles.count}>{interests.length}/12</span></h2>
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
      </section>

      {/* Müzik prompt'ları */}
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Müzik Soruları</h2>
        <p className={styles.hint}>Kısa cevaplar profilini kişiselleştirir (opsiyonel).</p>
        {PROMPTS.map((p) => (
          <div key={p.key} className={styles.promptField}>
            <span className={styles.label}>{p.question}</span>
            <div className={styles.promptRow}>
              <input className={styles.input} maxLength={200}
                value={prompts[p.key] ?? ''}
                onChange={(e) => setPrompts((prev) => ({ ...prev, [p.key]: e.target.value }))}
                placeholder="Cevabın…" />
              <button type="button" className={styles.saveBtnSm} onClick={() => savePrompt(p.key)} disabled={pending}>
                Kaydet
              </button>
            </div>
          </div>
        ))}
      </section>
    </div>
  )
}
