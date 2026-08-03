'use client'

import { useCallback, useState } from 'react'
import type { ManifestoPayload, RedLine, RedLineType } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Global manifesto düzenleyici — TÜM listelerin üstünde geçerli kurallar.
 *
 * ⚠ `hard_filters` gerçek bir kırmızı çizgidir: `rosetta_gate` bunları playlist
 * kırmızı çizgileriyle BİRLEŞTİRİR (0197 satır 227) ve eşleşen şarkının skorunu
 * hiç hesaplamaz. Buraya "Bengü" yazmak, 39 listenin hepsinde Bengü'yü kapatır.
 * Metin bunu açıkça söylemeli — kullanıcı sandığından geniş bir sınır koyuyor.
 *
 * ⚠ `vocal_pref` ve `era_bias` şu an motor tarafından OKUNMUYOR (0197 yalnız
 * `hard_filters` okuyor). Kaydedilirler ama davranışı değiştirmezler; arayüz
 * bunu gizlemez — çalıştığı sanılan bir ayar, çalışmayan bir ayardan kötüdür.
 */

const RED_LINE_TYPES: { key: RedLineType; label: string; placeholder: string }[] = [
  { key: 'artist', label: 'Sanatçı', placeholder: 'Örn. Bengü' },
  { key: 'genre', label: 'Tür', placeholder: 'Örn. arabesk' },
  { key: 'tag', label: 'Etiket', placeholder: 'Örn. synthwave' },
  { key: 'year_before', label: 'Şu yıldan önce', placeholder: 'Örn. 1990' },
  { key: 'year_after', label: 'Şu yıldan sonra', placeholder: 'Örn. 2030' },
]

export function ManifestoEditor({ initial }: { initial: ManifestoPayload }) {
  const [filters, setFilters] = useState<RedLine[]>(initial.hard_filters ?? [])
  const [rlType, setRlType] = useState<RedLineType>('artist')
  const [rlValue, setRlValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const add = useCallback(() => {
    const v = rlValue.trim()
    if (!v) return
    setFilters((prev) =>
      prev.some((p) => p.type === rlType && p.value === v) ? prev : [...prev, { type: rlType, value: v }],
    )
    setRlValue('')
  }, [rlType, rlValue])

  const save = useCallback(async () => {
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch('/api/rosetta/manifesto', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ hard_filters: filters }),
      })
      setStatus(res.ok ? 'Kaydedildi' : 'Kaydedilemedi — tekrar dene')
    } catch {
      setStatus('Ağ hatası — tekrar dene')
    } finally {
      setSaving(false)
    }
  }, [filters])

  return (
    <div className={styles.annotate}>
      <p className={styles.criterion}>
        Buradaki sınırlar <strong>tüm listelerinde</strong> geçerlidir. Bir playlist&apos;in kendi
        kırmızı çizgisiyle birleşir ve eşleşen şarkının skoru hiç hesaplanmaz.
      </p>

      <div className={styles.facetGroup}>
        <div className={styles.facetHead}>
          <span className={styles.facetLabel}>HİÇBİR LİSTEME GİRMEZ</span>
          <span className={styles.facetQuestion}>Ne olursa olsun istemediklerin</span>
        </div>

        {filters.length > 0 ? (
          <div className={styles.chips}>
            {filters.map((rl, i) => (
              <button
                key={`${rl.type}-${rl.value}-${i}`}
                type="button"
                className={`${styles.chip} ${styles.chipRed}`}
                onClick={() => setFilters((p) => p.filter((_, j) => j !== i))}
                title="Kaldır"
              >
                {RED_LINE_TYPES.find((t) => t.key === rl.type)?.label}: {rl.value} ✕
              </button>
            ))}
          </div>
        ) : (
          <p className={styles.criterion}>
            Henüz global sınır yok. Bu normaldir — çoğu tercih listeye özeldir, buraya yalnız
            &quot;asla&quot; dediklerin girer.
          </p>
        )}

        <div className={styles.inlineForm}>
          <select
            value={rlType}
            onChange={(e) => setRlType(e.target.value as RedLineType)}
            className={styles.select}
            aria-label="Sınır tipi"
          >
            {RED_LINE_TYPES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
          <input
            value={rlValue}
            onChange={(e) => setRlValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                add()
              }
            }}
            placeholder={RED_LINE_TYPES.find((t) => t.key === rlType)?.placeholder}
            className={styles.input}
            aria-label="Sınır değeri"
          />
          <button type="button" className={styles.ghostButton} onClick={add}>
            Ekle
          </button>
        </div>
      </div>

      <div className={styles.actionRow}>
        <button type="button" className={styles.primaryButton} onClick={save} disabled={saving}>
          {saving ? 'Kaydediliyor…' : 'Manifestoyu kaydet'}
        </button>
        {status && <span className={styles.statusText}>{status}</span>}
      </div>
    </div>
  )
}
