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
 * ⚠ `era_bias` bir EĞİLİMDİR, sınır değil: bekçi skoru 0.75 çarpar, sıfırlamaz
 * (0204). "1990 sonrasını severim" diyen biri 1989 yapımı bir başyapıtı
 * sessizce kaybetmemeli. Sert sınır isteyen `year_before`/`year_after`
 * kırmızı çizgisini kullanır — arayüz bu ayrımı açıkça söyler.
 *
 * ⚠ `vocal_pref` YOK: ölçüldü, sanatçı vokal cinsiyeti verisi bu veritabanında
 * yok (`gender` yalnız `social_profiles`'ta = kullanıcı cinsiyeti). Çalıştığı
 * sanılan bir ayar, hiç olmayan ayardan kötüdür.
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
  // Yıl alanları METİN olarak tutulur: `number` state'te kullanıcı alanı
  // silmeye çalışınca NaN ya da 0 sıkışır ve kutu temizlenemez.
  const [eraFrom, setEraFrom] = useState(initial.era_bias?.from?.toString() ?? '')
  const [eraTo, setEraTo] = useState(initial.era_bias?.to?.toString() ?? '')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const eraError =
    eraFrom && eraTo && Number(eraFrom) > Number(eraTo)
      ? 'Başlangıç yılı bitiş yılından büyük olamaz'
      : null

  const add = useCallback(() => {
    const v = rlValue.trim()
    if (!v) return
    setFilters((prev) =>
      prev.some((p) => p.type === rlType && p.value === v) ? prev : [...prev, { type: rlType, value: v }],
    )
    setRlValue('')
  }, [rlType, rlValue])

  const save = useCallback(async () => {
    if (eraError) {
      setStatus(eraError)
      return
    }
    setSaving(true)
    setStatus(null)
    try {
      const from = eraFrom ? Number(eraFrom) : undefined
      const to = eraTo ? Number(eraTo) : undefined
      const res = await fetch('/api/rosetta/manifesto', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          hard_filters: filters,
          // İki uç da boşsa alan hiç gönderilmez — boş bir `era_bias` nesnesi
          // yazmak, motorda "eğilim var ama sınırsız" gibi anlamsız bir durum
          // üretirdi.
          ...(from != null || to != null
            ? { era_bias: { ...(from != null ? { from } : {}), ...(to != null ? { to } : {}) } }
            : {}),
        }),
      })
      setStatus(res.ok ? 'Kaydedildi' : 'Kaydedilemedi — tekrar dene')
    } catch {
      setStatus('Ağ hatası — tekrar dene')
    } finally {
      setSaving(false)
    }
  }, [filters, eraFrom, eraTo, eraError])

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

      {/* Dönem eğilimi — SINIR DEĞİL, eğilim. Bu ayrım metinde açıkça yazılı:
          kullanıcı sert sınır sandığı bir şeyi yumuşak zannetmemeli, tersi de. */}
      <div className={styles.facetGroup}>
        <div className={styles.facetHead}>
          <span className={styles.facetLabel}>DÖNEM EĞİLİMİ</span>
          <span className={styles.facetQuestion}>Hangi yıllara yakınsın? (opsiyonel)</span>
        </div>
        <div className={styles.inlineForm}>
          <input
            type="number"
            inputMode="numeric"
            min={1900}
            max={2100}
            value={eraFrom}
            onChange={(e) => setEraFrom(e.target.value)}
            placeholder="1990"
            className={styles.input}
            aria-label="Başlangıç yılı"
          />
          <span className={styles.cardMeta}>—</span>
          <input
            type="number"
            inputMode="numeric"
            min={1900}
            max={2100}
            value={eraTo}
            onChange={(e) => setEraTo(e.target.value)}
            placeholder="2026"
            className={styles.input}
            aria-label="Bitiş yılı"
          />
          {(eraFrom || eraTo) && (
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => {
                setEraFrom('')
                setEraTo('')
              }}
            >
              Temizle
            </button>
          )}
        </div>
        <p className={styles.criterion}>
          Bu bir <strong>sınır değil, eğilim</strong>: aralık dışındaki şarkının skoru düşer ama
          elenmez — 1989 yapımı bir başyapıtı kaybetmeyesin diye. Kesin sınır istiyorsan yukarıdan{' '}
          <em>&quot;Şu yıldan önce/sonra&quot;</em> ekle. Yılı bilinmeyen şarkılar
          cezalandırılmaz.
        </p>
        {eraError && <p className={styles.warn}>{eraError}</p>}
      </div>

      <div className={styles.actionRow}>
        <button
          type="button"
          className={styles.primaryButton}
          onClick={save}
          disabled={saving || Boolean(eraError)}
        >
          {saving ? 'Kaydediliyor…' : 'Manifestoyu kaydet'}
        </button>
        {status && (
          <span className={styles.statusText} role="status">
            {status}
          </span>
        )}
      </div>
    </div>
  )
}
