'use client'

import { useId, useState, useTransition } from 'react'
import { MapPin, SlidersHorizontal } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { Toggle } from '@/components/ui/toggle'
import { useToast } from '@/components/ui/toast'
import { saveMatchFilters } from '@/lib/social/match-filters-actions'
import {
  GENDER_PREF_OPTIONS,
  MAX_AGE,
  MIN_AGE,
  activeFilterCount,
  ageRangeLabel,
  type GenderPrefValue,
  type MatchFilters,
} from '@/lib/social/match-filters-shared'
import styles from './match-filters-panel.module.css'

/**
 * Eşleşme filtre paneli — Efendim kararı (2026-09-20): yaş aralığı, cinsiyet
 * tercihi ve "aynı şehir" kullanıcının KENDİ seçimidir.
 *
 * Yüzey: tetikleyici (rozetli düğme) + alttan açılan sheet (Modal, mobilde iOS
 * sheet). Sade tutuldu — üç bölüm, tek eylem. Kaydet basınca DB bugünün eşleşme
 * ve önerilerini yeni filtreyle yeniden kurar; `onApplied` sayfayı tazeler.
 *
 * Varsayılan hepsi KAPALI: yaş sürgüleri uçlardayken sınır YOK sayılır
 * (18 = alt sınır yok, 99 = üst sınır yok), hiçbir cinsiyet seçili değilse herkes.
 */
export function MatchFiltersPanel({
  initial,
  onApplied,
}: {
  initial: MatchFilters
  onApplied: () => void
}) {
  const [open, setOpen] = useState(false)
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [pending, startTransition] = useTransition()
  const { toast } = useToast()
  const baslikId = useId()

  const sayi = activeFilterCount(saved)
  const sehirYok = !draft.city

  function openPanel() {
    setDraft(saved)
    setOpen(true)
  }

  function toggleGender(v: GenderPrefValue) {
    setDraft((d) => ({
      ...d,
      genderPref: d.genderPref.includes(v) ? d.genderPref.filter((g) => g !== v) : [...d.genderPref, v],
    }))
  }

  // Sürgü uçtaysa "sınır yok" (null). Alt ve üst birbirini geçemez.
  function setMin(v: number) {
    setDraft((d) => {
      const max = d.ageMax ?? MAX_AGE
      const min = Math.min(v, max)
      return { ...d, ageMin: min <= MIN_AGE ? null : min }
    })
  }
  function setMax(v: number) {
    setDraft((d) => {
      const min = d.ageMin ?? MIN_AGE
      const max = Math.max(v, min)
      return { ...d, ageMax: max >= MAX_AGE ? null : max }
    })
  }

  function reset() {
    setDraft((d) => ({ ...d, ageMin: null, ageMax: null, sameCityOnly: false, genderPref: [] }))
  }

  function apply() {
    startTransition(async () => {
      const res = await saveMatchFilters({
        ageMin: draft.ageMin,
        ageMax: draft.ageMax,
        sameCityOnly: draft.sameCityOnly,
        genderPref: draft.genderPref,
      })
      if (res.ok) {
        setSaved(draft)
        setOpen(false)
        toast('success', 'Filters updated.')
        onApplied()
      } else {
        toast('error', res.error)
      }
    })
  }

  const minDeger = draft.ageMin ?? MIN_AGE
  const maxDeger = draft.ageMax ?? MAX_AGE
  const degisti =
    draft.ageMin !== saved.ageMin ||
    draft.ageMax !== saved.ageMax ||
    draft.sameCityOnly !== saved.sameCityOnly ||
    draft.genderPref.length !== saved.genderPref.length ||
    draft.genderPref.some((g) => !saved.genderPref.includes(g))

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        onClick={openPanel}
        aria-haspopup="dialog"
        aria-label={sayi > 0 ? `Filters, ${sayi} active` : 'Filters'}
      >
        <SlidersHorizontal size={15} strokeWidth={1.75} aria-hidden />
        <span>Filters</span>
        {sayi > 0 && <span className={styles.count}>{sayi}</span>}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Match filters">
        <div className={styles.body} aria-labelledby={baslikId}>
          <p id={baslikId} className={styles.intro}>
            Choose who shows up in your matches and suggestions. Leave everything off to see everyone.
          </p>

          {/* ── Cinsiyet tercihi ── */}
          <section className={styles.group} aria-label="Show me">
            <h3 className={styles.groupTitle}>Show me</h3>
            <div className={styles.chips} role="group" aria-label="Gender preference">
              {GENDER_PREF_OPTIONS.map((opt) => {
                const on = draft.genderPref.includes(opt.value)
                return (
                  <button
                    key={opt.value}
                    type="button"
                    className={`${styles.chip} ${on ? styles.chipOn : ''}`}
                    aria-pressed={on}
                    onClick={() => toggleGender(opt.value)}
                  >
                    {opt.label}
                  </button>
                )
              })}
            </div>
            <p className={styles.hint}>
              {draft.genderPref.length === 0 ? 'Everyone' : 'Only the selected'}
            </p>
          </section>

          {/* ── Yaş aralığı ── */}
          <section className={styles.group} aria-label="Age range">
            <div className={styles.groupHead}>
              <h3 className={styles.groupTitle}>Age</h3>
              <output className={styles.value}>{ageRangeLabel(draft.ageMin, draft.ageMax)}</output>
            </div>
            <label className={styles.sliderRow}>
              <span className={styles.sliderLabel}>From</span>
              <input name="minAge"
                type="range"
                className={styles.slider}
                min={MIN_AGE}
                max={MAX_AGE}
                step={1}
                value={minDeger}
                onChange={(e) => setMin(Number(e.target.value))}
                aria-valuetext={draft.ageMin === null ? 'No minimum' : `${draft.ageMin}`}
              />
            </label>
            <label className={styles.sliderRow}>
              <span className={styles.sliderLabel}>To</span>
              <input name="maxAge"
                type="range"
                className={styles.slider}
                min={MIN_AGE}
                max={MAX_AGE}
                step={1}
                value={maxDeger}
                onChange={(e) => setMax(Number(e.target.value))}
                aria-valuetext={draft.ageMax === null ? 'No maximum' : `${draft.ageMax}`}
              />
            </label>
          </section>

          {/* ── Aynı şehir ── */}
          <section className={`${styles.group} ${styles.rowGroup}`}>
            <div className={styles.rowText}>
              <h3 className={styles.groupTitle}>
                <MapPin size={14} strokeWidth={1.75} aria-hidden /> Same city as me
              </h3>
              <p className={styles.hint}>
                {sehirYok ? 'Add a city to your profile to use this.' : `Only people in ${draft.city}`}
              </p>
            </div>
            <Toggle
              label="Only show people in my city"
              checked={draft.sameCityOnly}
              disabled={sehirYok}
              onChange={(e) => setDraft((d) => ({ ...d, sameCityOnly: e.target.checked }))}
            />
          </section>

          <div className={styles.footer}>
            <Button variant="ghost" onClick={reset} disabled={pending}>
              Reset
            </Button>
            <Button onClick={apply} loading={pending} disabled={!degisti}>
              Apply
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
