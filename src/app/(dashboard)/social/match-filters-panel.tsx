'use client'

import { useState, useTransition } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import { InterestPicker } from '@/components/social/interest-picker'
import { AgeRangeSlider } from './age-range-slider'
import { saveMatchFilters, clearMatchFilters } from '@/lib/social/match-filters-actions'
import type { MatchFilters } from '@/lib/social/match-filters'
import styles from './match-filters-panel.module.css'

// FAZ 1 UI — Sert filtreler paneli (yaş/şehir/ilgi alanı + ters-ilgi).
//   docs/plans/active/sosyal-filtreleme-ve-oneri-plani.md §3.
//   Kaydedilince RPC tarafı (build_match_batch/get_suggestions) otomatik
//   uygular — burada yalnız user_match_filters satırı yazılır.

const DESIRED_MAX = 5
const AGE_FLOOR = 18
const AGE_CEIL = 65

function hasActiveFilters(f: MatchFilters): boolean {
  return (
    f.ageMin != null ||
    f.ageMax != null ||
    f.sameCityOnly ||
    f.interestKeys.length > 0 ||
    f.desiredPartnerInterests.length > 0
  )
}

export function MatchFiltersPanel({ initial }: { initial: MatchFilters }) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<MatchFilters>(initial)
  const [saved, setSaved] = useState<MatchFilters>(initial)
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const active = hasActiveFilters(saved)

  function openPanel() {
    setDraft(saved)
    setError(null)
    setOpen(true)
  }

  function save() {
    setError(null)
    startTransition(async () => {
      const res = await saveMatchFilters(draft)
      if (!res.ok) {
        setError(res.error)
        return
      }
      setSaved(draft)
      setOpen(false)
    })
  }

  function clearAll() {
    setError(null)
    startTransition(async () => {
      const res = await clearMatchFilters()
      if (!res.ok) {
        setError(res.error)
        return
      }
      const empty: MatchFilters = {
        ageMin: null,
        ageMax: null,
        sameCityOnly: false,
        interestKeys: [],
        desiredPartnerInterests: [],
      }
      setSaved(empty)
      setDraft(empty)
      setOpen(false)
    })
  }

  return (
    <>
      <button
        type="button"
        className={`${styles.trigger} ${active ? styles.triggerActive : ''}`}
        onClick={openPanel}
        aria-label="Eşleşme filtrelerini aç"
      >
        <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
        Filtrele
        {active && <span className={styles.dot} aria-hidden />}
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Eşleşme filtreleri">
        <div className={styles.body}>
          <p className={styles.hint}>
            Yalnızca kriterlerine uyan kişiler eşleşme ve önerilerde gösterilir.
            Boş bıraktığın alanlar filtre uygulamaz.
          </p>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionEmoji} aria-hidden>🎂</span>
              <h3 className={styles.sectionTitle}>Yaş aralığı</h3>
            </div>
            {/* Dating-app tarzı çift uçlu range slider (2026-07-18, Efendim:
                "klavye açılarak girmek yerine kaydırarak belirleyebilmeliyim"). */}
            <AgeRangeSlider
              min={draft.ageMin ?? AGE_FLOOR}
              max={draft.ageMax ?? AGE_CEIL}
              onChange={(min, max) => setDraft((d) => ({ ...d, ageMin: min, ageMax: max }))}
            />
          </section>

          <section className={styles.section}>
            <div className={styles.toggleRow}>
              <div className={styles.toggleText}>
                <span className={styles.sectionEmoji} aria-hidden>📍</span>
                <div>
                  <h3 className={styles.sectionTitle}>Yalnızca aynı şehir</h3>
                  <p className={styles.sectionHint}>Sadece kendi şehrindekiler gösterilir.</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={draft.sameCityOnly}
                className={`${styles.switch} ${draft.sameCityOnly ? styles.switchOn : ''}`}
                onClick={() => setDraft((d) => ({ ...d, sameCityOnly: !d.sameCityOnly }))}
              >
                <span className={styles.switchThumb} />
              </button>
            </div>
          </section>

          {/* "Benim ilgi alanlarım" bölümü kaldırıldı (2026-07-18, Efendim:
              "onlar zaten Profil sayfamda tanımlanıyor, filtre ekranının amacı
              benim bilgilerimi düzenlemek değil"). draft.interestKeys state'te
              kalır (kaydedilirken eski değer korunur) — yalnız UI'dan kaldırıldı,
              DB/RPC tarafı (interest_keys sütunu, eşleşme motoru) dokunulmadı. */}
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <span className={styles.sectionEmoji} aria-hidden>✨</span>
              <h3 className={styles.sectionTitle}>Karşı tarafta görmek istediklerim</h3>
            </div>
            <p className={styles.sectionHint}>
              Kendinde olmasa da karşı tarafta aradığın ilgi alanları.
            </p>
            <InterestPicker
              selected={draft.desiredPartnerInterests}
              max={DESIRED_MAX}
              onChange={(keys) => setDraft((d) => ({ ...d, desiredPartnerInterests: keys }))}
            />
          </section>

          {error && <p className={styles.error} role="alert">{error}</p>}

          <div className={styles.actions}>
            <Button variant="ghost" size="sm" disabled={pending} onClick={clearAll}>
              Filtreleri temizle
            </Button>
            <Button variant="primary" size="sm" loading={pending} onClick={save}>
              Kaydet
            </Button>
          </div>
        </div>
      </Modal>
    </>
  )
}
