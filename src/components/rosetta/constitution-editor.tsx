'use client'

import { useCallback, useState } from 'react'
import type { ConstitutionRow } from '@/lib/rosetta/queries'
import type { PlaylistClass, RedLine, RedLineType, RosettaTag } from '@/lib/rosetta/types'
import { CLASS_LABELS } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Anayasa düzenleyici — playlist'in 5 sorusunu cevaplar.
 *
 * ⚠ `purpose` ve `red_lines` ölçümden ÜRETİLEMEZ (0199) — yalnız kullanıcı
 * doldurur. Boş olmaları eksik veri değil, beklenen durumdur.
 *
 * ⚠ Sınıf seçimi kritik: bekçi eşiği sınıfa göre değişir (0197). Koleksiyon ve
 * sanatçı arşivinde düşük çeşitlilik kusur değil, kasıtlı tercihtir.
 */

const CLASSES = Object.keys(CLASS_LABELS) as PlaylistClass[]

const RED_LINE_TYPES: { key: RedLineType; label: string; placeholder: string }[] = [
  { key: 'artist', label: 'Sanatçı', placeholder: 'Örn. Bengü' },
  { key: 'genre', label: 'Tür', placeholder: 'Örn. trap' },
  { key: 'tag', label: 'Etiket', placeholder: 'Örn. synthwave' },
  { key: 'year_before', label: 'Şu yıldan önce', placeholder: 'Örn. 2000' },
  { key: 'year_after', label: 'Şu yıldan sonra', placeholder: 'Örn. 2020' },
]

interface Props {
  row: ConstitutionRow
  allTags: RosettaTag[]
}

export function ConstitutionEditor({ row, allTags }: Props) {
  const [open, setOpen] = useState(false)
  const [cls, setCls] = useState<PlaylistClass>(row.class)
  const [purpose, setPurpose] = useState(row.purpose ?? '')
  const [dna, setDna] = useState(row.dna_statement ?? '')
  const [redLines, setRedLines] = useState<RedLine[]>(row.red_lines)
  const [seeking, setSeeking] = useState<Set<string>>(
    () => new Set(row.seeking.map((s) => s.tag)),
  )
  const [rlType, setRlType] = useState<RedLineType>('artist')
  const [rlValue, setRlValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)

  const addRedLine = useCallback(() => {
    const v = rlValue.trim()
    if (!v) return
    setRedLines((prev) => [...prev, { type: rlType, value: v }])
    setRlValue('')
  }, [rlType, rlValue])

  const save = useCallback(async () => {
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch('/api/rosetta/constitution', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          playlist_id: row.playlist_id,
          playlistClass: cls,
          purpose: purpose.trim() || null,
          dna_statement: dna.trim() || null,
          red_lines: redLines,
          seeking: [...seeking].map((tag) => ({ tag, weight: 1 })),
        }),
      })
      setStatus(res.ok ? 'Kaydedildi' : 'Kaydedilemedi — tekrar dene')
    } catch {
      setStatus('Ağ hatası — tekrar dene')
    } finally {
      setSaving(false)
    }
  }, [row.playlist_id, cls, purpose, dna, redLines, seeking])

  const toggleSeek = useCallback((key: string) => {
    setSeeking((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  return (
    <div className={styles.editorRow}>
      <button
        type="button"
        className={styles.editorHeader}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className={styles.rowMain}>
          <span className={styles.rowTitle}>{row.playlist_name}</span>
          <span className={styles.rowSub}>
            {row.purpose ?? row.dna_statement ?? 'Amacı henüz yazılmadı'}
          </span>
        </span>
        <span className={styles.classBadge}>{CLASS_LABELS[cls]?.label ?? cls}</span>
        <span className={styles.rowNum}>{row.track_count ?? '—'}</span>
        <span className={styles.chevron}>{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className={styles.editorBody}>
          {/* 1. Sınıf — bekçi eşiğini bu belirler */}
          <div className={styles.facetGroup}>
            <span className={styles.facetLabel}>SINIF</span>
            <div className={styles.chips}>
              {CLASSES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCls(c)}
                  className={`${styles.chip} ${cls === c ? styles.chipActive : ''}`}
                  aria-pressed={cls === c}
                >
                  {CLASS_LABELS[c].label}
                </button>
              ))}
            </div>
            <p className={styles.criterion}>{CLASS_LABELS[cls].criterion}</p>
          </div>

          {/* 2. Neden var */}
          <div className={styles.facetGroup}>
            <span className={styles.facetLabel}>BU PLAYLIST NEDEN VAR?</span>
            <textarea
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Amalfi = İtalya haritası değil; deniz, eski cabrio, yaz tatili hissi"
              rows={2}
              className={styles.textarea}
            />
          </div>

          {/* 3. Kırmızı çizgiler — KESİN red */}
          <div className={styles.facetGroup}>
            <span className={styles.facetLabel}>BU LİSTEYE ASLA GİRMEZ</span>
            {redLines.length > 0 && (
              <div className={styles.chips}>
                {redLines.map((rl, i) => (
                  <button
                    key={`${rl.type}-${rl.value}-${i}`}
                    type="button"
                    className={`${styles.chip} ${styles.chipRed}`}
                    onClick={() => setRedLines((p) => p.filter((_, j) => j !== i))}
                    title="Kaldır"
                  >
                    {RED_LINE_TYPES.find((t) => t.key === rl.type)?.label}: {rl.value} ✕
                  </button>
                ))}
              </div>
            )}
            <div className={styles.inlineForm}>
              <select
                value={rlType}
                onChange={(e) => setRlType(e.target.value as RedLineType)}
                className={styles.select}
                aria-label="Kırmızı çizgi tipi"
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
                    addRedLine()
                  }
                }}
                placeholder={RED_LINE_TYPES.find((t) => t.key === rlType)?.placeholder}
                className={styles.input}
                aria-label="Kırmızı çizgi değeri"
              />
              <button type="button" className={styles.ghostButton} onClick={addRedLine}>
                Ekle
              </button>
            </div>
            <p className={styles.criterion}>
              Kırmızı çizgi bir olasılık değil, bir sınırdır. Eşleşirse skor hiç hesaplanmaz.
            </p>
          </div>

          {/* 4. Aranan his */}
          <div className={styles.facetGroup}>
            <span className={styles.facetLabel}>YENİ ŞARKI EKLERKEN NE ARANIR?</span>
            <div className={styles.chips}>
              {allTags.map((t) => (
                <button
                  key={t.tag_key}
                  type="button"
                  onClick={() => toggleSeek(t.tag_key)}
                  className={`${styles.chip} ${seeking.has(t.tag_key) ? styles.chipActive : ''} ${
                    t.anchor_count === 0 ? styles.chipMuted : ''
                  }`}
                  aria-pressed={seeking.has(t.tag_key)}
                  title={
                    t.anchor_count === 0
                      ? 'Örneği yok — skorlamaya girmez. Etiketleme sekmesinden mihenk taşı işaretle.'
                      : `${t.anchor_count} mihenk taşı`
                  }
                >
                  {t.label}
                  {t.anchor_count > 0 && (
                    <span className={styles.anchorCount}>{t.anchor_count}</span>
                  )}
                </button>
              ))}
            </div>
            <p className={styles.criterion}>
              Soluk çipler örneksiz — skorlamaya girmezler. Etiketleme sekmesinden mihenk taşı
              işaretleyince canlanırlar.
            </p>
          </div>

          {/* 5. Silinirse ne kaybolur */}
          <div className={styles.facetGroup}>
            <span className={styles.facetLabel}>SİLİNİRSE NE KAYBOLUR? (PLAYLIST DNA&apos;SI)</span>
            <textarea
              value={dna}
              onChange={(e) => setDna(e.target.value)}
              placeholder="Bu soruya net cevap veremiyorsan, listenin özgün kimliği zayıftır."
              rows={2}
              className={styles.textarea}
            />
          </div>

          <div className={styles.actionRow}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={save}
              disabled={saving}
            >
              {saving ? 'Kaydediliyor…' : 'Anayasayı kaydet'}
            </button>
            {status && (
              <span className={styles.statusText} role="status">
                {status}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
