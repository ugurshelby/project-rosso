'use client'

import { useState, useTransition, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { updateDisplayName } from '@/lib/social/onboarding'
import { useToast } from '@/components/ui/toast'
import styles from './account-summary.module.css'

/**
 * Görünen ad — yerinde düzenleme (D-FAZ 1, 2026-08-02).
 *
 * Önceki hâl: kart "Fotoğraf ve adı profilde düzenle" diye `/profile`'a
 * yönlendiriyordu. Efendim (ST3): ad değiştirmek için sayfa değiştirmek
 * gereksiz — kartın işi zaten bu.
 *
 * Fotoğraf hâlâ profil sayfasında (PhotoManagerModal orada yaşıyor, kırpma
 * akışıyla birlikte) — burada yalnız bilgi notu var, link değil.
 */
export function DisplayNameField({ initialName }: { initialName: string }) {
  const [editing, setEditing] = useState(false)
  const [value, setValue] = useState(initialName)
  const [saved, setSaved] = useState(initialName)
  const [pending, startTransition] = useTransition()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    if (editing) inputRef.current?.focus()
  }, [editing])

  function cancel() {
    setValue(saved)
    setEditing(false)
  }

  function save() {
    const next = value.trim()
    if (!next || next === saved) {
      cancel()
      return
    }
    startTransition(async () => {
      const res = await updateDisplayName(next)
      if (!res.ok) {
        toast('error', res.error)
        return
      }
      setSaved(res.data.displayName)
      setValue(res.data.displayName)
      setEditing(false)
      toast('success', 'Görünen adın güncellendi.')
      // Kartın üstündeki hero bandı ve diğer yüzeyler sunucudan gelir.
      router.refresh()
    })
  }

  if (!editing) {
    return (
      <div className={styles.fieldRow}>
        <span className={styles.fieldLabel}>Görünen ad</span>
        <span className={styles.fieldValue}>{saved}</span>
        <button
          type="button"
          className={styles.fieldAction}
          onClick={() => setEditing(true)}
        >
          Düzenle
        </button>
      </div>
    )
  }

  return (
    <div className={styles.fieldRow}>
      <label className={styles.fieldLabel} htmlFor="display-name-input">
        Görünen ad
      </label>
      <input
        id="display-name-input"
        ref={inputRef}
        className={styles.fieldInput}
        value={value}
        maxLength={60}
        disabled={pending}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') { e.preventDefault(); save() }
          if (e.key === 'Escape') { e.preventDefault(); cancel() }
        }}
      />
      <span className={styles.fieldActions}>
        <button
          type="button"
          className={styles.fieldAction}
          onClick={cancel}
          disabled={pending}
        >
          İptal
        </button>
        <button
          type="button"
          className={styles.fieldActionPrimary}
          onClick={save}
          disabled={pending || value.trim().length === 0}
        >
          {pending ? 'Kaydediliyor…' : 'Kaydet'}
        </button>
      </span>
    </div>
  )
}
