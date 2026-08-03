'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { RosettaAnnotation, RosettaTag, Season, TagFacet } from '@/lib/rosetta/types'
import { CHIP_WARN_THRESHOLD, FACET_LABELS, FACET_QUESTIONS } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Etiketleme paneli — Rosetta'nın asıl giriş yüzeyi.
 *
 * Düşük sürtünme kuralı (plan §6.2):
 *  - Tek dokunuş = çip seç · Mihenk taşı = büyük buton
 *  - Serbest metin her zaman opsiyonel, hiçbir akışı bloklamaz
 *  - Kaydet → sıradaki karta geç
 *
 * ⚠ MİHENK TAŞI kritik: imza yalnız `is_anchor` işaretli şarkılardan çıkar
 * (0197). Audio Features olmadığı için sistemin "kirli gitar nedir" sorusuna
 * verebileceği tek cevap kullanıcının işaretlediği örneklerdir.
 *
 * ⚠ MEVSİM TEK YERDE (0203): alt bölümdeki seçici. Çip sözlüğünde mevsim YOK.
 * Önceden ikisi de vardı ve ölçüldü — gerçekten çakıştılar.
 */

export interface AnnotateTarget {
  id: string
  title: string
  subtitle: string | null
  imageUrl: string | null
  meta: string | null
}

interface Props {
  targetType: 'track' | 'artist' | 'playlist'
  targets: AnnotateTarget[]
  tagsByFacet: Record<TagFacet, RosettaTag[]>
  existing: Record<string, RosettaAnnotation>
}

const SEASONS: { key: Season; label: string }[] = [
  { key: 'yaz', label: 'Yaz' },
  { key: 'sonbahar', label: 'Sonbahar' },
  { key: 'kis', label: 'Kış' },
  { key: 'ilkbahar', label: 'İlkbahar' },
]

const FACET_ORDER: TagFacet[] = ['emotion', 'context', 'atmosphere', 'sound']

export function AnnotatePanel({ targetType, targets, tagsByFacet, existing }: Props) {
  const [index, setIndex] = useState(0)
  const [saving, setSaving] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const [done, setDone] = useState<Set<string>>(() => new Set(Object.keys(existing)))

  // ⚠ Kaydedilen anotasyonlar yerel olarak da tutulur. Aksi hâlde kullanıcı
  // "Önceki" ile geri döndüğünde sunucudan gelen ESKİ veriyi görür ve az önce
  // yaptığı işaretleme kaybolmuş sanır (veri kaybı değil ama güven kaybı).
  const [saved, setSaved] = useState<Record<string, RosettaAnnotation>>({})
  const merged = useMemo(() => ({ ...existing, ...saved }), [existing, saved])

  // Kullanıcının eklediği çipler. Sunucudan gelen sözlüğe eklenir — sayfa
  // yenilenmeden de görünsünler.
  const [customTags, setCustomTags] = useState<RosettaTag[]>([])

  const current = targets[index]
  const prior = current ? merged[current.id] : undefined

  const [selected, setSelected] = useState<Set<string>>(new Set(prior?.tags ?? []))
  const [isAnchor, setIsAnchor] = useState(Boolean(prior?.is_anchor))
  const [isException, setIsException] = useState(Boolean(prior?.is_exception))
  const [energy, setEnergy] = useState<number | null>(prior?.energy ?? null)
  const [season, setSeason] = useState<Season | null>(prior?.season ?? null)
  const [story, setStory] = useState(prior?.story ?? '')
  const [loadedFor, setLoadedFor] = useState(current?.id ?? '')

  // Kart değişince formu o kartın mevcut verisiyle tazele.
  //
  // ⚠ Bu, React'in "türetilmiş state'i render sırasında güncelle" kalıbı
  // (react.dev/learn/you-might-not-need-an-effect). `useEffect` yerine bunu
  // kullanıyoruz çünkü effect bir kare geç çalışır ve kullanıcı bir an önceki
  // kartın çiplerini seçili görür — etiketleme akışında bu gerçek bir hata
  // üretir (yanlış karta yanlış çip basılır).
  if (current && loadedFor !== current.id) {
    const next = merged[current.id]
    setSelected(new Set(next?.tags ?? []))
    setIsAnchor(Boolean(next?.is_anchor))
    setIsException(Boolean(next?.is_exception))
    setEnergy(next?.energy ?? null)
    setSeason(next?.season ?? null)
    setStory(next?.story ?? '')
    setLoadedFor(current.id)
    setStatus(null)
  }

  // Sistem çipleri + kullanıcının eklediklerini facet başına birleştir.
  const facetTags = useMemo(() => {
    const out = {} as Record<TagFacet, RosettaTag[]>
    for (const f of FACET_ORDER) {
      out[f] = [...(tagsByFacet[f] ?? []), ...customTags.filter((t) => t.facet === f)]
    }
    return out
  }, [tagsByFacet, customTags])

  const isLast = index === targets.length - 1
  const tooManyChips = selected.size > CHIP_WARN_THRESHOLD

  const toggle = useCallback((key: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }, [])

  const advance = useCallback(() => {
    setIndex((i) => Math.min(i + 1, targets.length - 1))
  }, [targets.length])

  const save = useCallback(async () => {
    if (!current || saving) return
    setSaving(true)
    setStatus(null)
    try {
      const res = await fetch('/api/rosetta/annotate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          target_type: targetType,
          target_id: current.id,
          tags: [...selected],
          energy,
          season,
          story: story.trim() || null,
          is_anchor: isAnchor,
          is_exception: isException,
        }),
      })
      if (!res.ok) {
        setStatus('Kaydedilemedi — tekrar dene')
        return
      }
      const json = (await res.json()) as { signatures_rebuilt?: string[] }
      setDone((prev) => new Set(prev).add(current.id))
      // Yerel kopyayı da güncelle — "Önceki" ile dönünce doğru veri görünsün.
      setSaved((prev) => ({
        ...prev,
        [current.id]: {
          id: prev[current.id]?.id ?? current.id,
          target_type: targetType,
          target_id: current.id,
          tags: [...selected],
          energy,
          hour_hint: null,
          season,
          story: story.trim() || null,
          is_anchor: isAnchor,
          is_exception: isException,
          exception_note: null,
        },
      }))
      setStatus(
        json.signatures_rebuilt?.length
          ? `Kaydedildi · ${json.signatures_rebuilt.length} etiketin imzası tazelendi`
          : 'Kaydedildi',
      )
      advance()
    } catch {
      setStatus('Ağ hatası — tekrar dene')
    } finally {
      setSaving(false)
    }
  }, [current, saving, targetType, selected, energy, season, story, isAnchor, isException, advance])

  // Klavye kısayolları — seri etiketleme için.
  //
  // ⚠ Yazma alanlarında (textarea/input) DEVRE DIŞI: kullanıcı anı yazarken
  // "a" harfine basınca şarkı mihenk taşı olmamalı.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null
      const tag = el?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || el?.isContentEditable) return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (e.key === 'Enter') {
        e.preventDefault()
        void save()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        if (!isLast) advance()
      } else if (e.key === 'a' || e.key === 'A') {
        if (targetType !== 'track') return
        e.preventDefault()
        setIsAnchor((v) => !v)
      } else if (e.key >= '1' && e.key <= '9') {
        e.preventDefault()
        setEnergy(Number(e.key))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        setIndex((i) => Math.max(i - 1, 0))
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        advance()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save, advance, isLast, targetType])

  if (!current) {
    return (
      <div className={styles.empty}>
        Etiketlenecek {targetType === 'track' ? 'şarkı' : targetType === 'artist' ? 'sanatçı' : 'liste'}{' '}
        kalmadı. Hepsini işaretledin.
      </div>
    )
  }

  return (
    <div className={styles.annotate}>
      {/* Hedef kartı */}
      <div className={styles.targetCard}>
        <div className={styles.targetMain}>
          <span className={styles.targetTitle}>{current.title}</span>
          {current.subtitle && <span className={styles.targetSub}>{current.subtitle}</span>}
          {current.meta && <span className={styles.cardMeta}>{current.meta}</span>}
        </div>
        <div className={styles.targetNav}>
          <span className={styles.cardMeta}>
            {index + 1}/{targets.length} · {done.size} işaretli
          </span>
          <div className={styles.navButtons}>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => setIndex((i) => Math.max(i - 1, 0))}
              disabled={index === 0}
            >
              Önceki
            </button>
            <button
              type="button"
              className={styles.ghostButton}
              onClick={advance}
              disabled={isLast}
            >
              Atla
            </button>
          </div>
        </div>
      </div>

      {/* Mihenk taşı — imzayı besleyen TEK şey, bu yüzden büyük ve en üstte.
          Önceden küçük onay kutusuydu ve ölçüldü: 4 şarkının hiçbirinde
          işaretlenmemişti — yani girilen hiçbir veri motora geçmiyordu. */}
      {targetType === 'track' && (
        <button
          type="button"
          onClick={() => setIsAnchor((v) => !v)}
          aria-pressed={isAnchor}
          className={`${styles.anchorButton} ${isAnchor ? styles.anchorButtonOn : ''}`}
        >
          <span className={styles.anchorStar} aria-hidden="true">
            {isAnchor ? '★' : '☆'}
          </span>
          <span className={styles.anchorText}>
            <strong>{isAnchor ? 'Mihenk taşı ✓' : 'Mihenk taşı yap'}</strong>
            <span className={styles.anchorHint}>
              Sistem seçtiğin çiplerin ne demek olduğunu yalnız bu şarkılardan öğrenir.
            </span>
          </span>
          <kbd className={styles.kbd}>A</kbd>
        </button>
      )}

      {/* Çip panelleri */}
      {FACET_ORDER.map((facet) => {
        const list = facetTags[facet]
        if (!list?.length) return null
        return (
          <div key={facet} className={styles.facetGroup}>
            <div className={styles.facetHead}>
              <span className={styles.facetLabel}>{FACET_LABELS[facet].toUpperCase()}</span>
              <span className={styles.facetQuestion}>{FACET_QUESTIONS[facet]}</span>
            </div>
            <div className={styles.chips}>
              {list.map((t) => (
                <button
                  key={t.tag_key}
                  type="button"
                  onClick={() => toggle(t.tag_key)}
                  className={`${styles.chip} ${selected.has(t.tag_key) ? styles.chipActive : ''}`}
                  aria-pressed={selected.has(t.tag_key)}
                >
                  {t.label}
                  {t.anchor_count > 0 && (
                    <span className={styles.anchorCount}>{t.anchor_count}</span>
                  )}
                </button>
              ))}
              <CustomTagInput
                facet={facet}
                onAdded={(tag) => {
                  setCustomTags((prev) =>
                    prev.some((p) => p.tag_key === tag.tag_key) ? prev : [...prev, tag],
                  )
                  // Yeni çipi hemen seçili yap — kullanıcı zaten bu şarkı için
                  // yazdı, bir de elle basması gereksiz sürtünme.
                  setSelected((prev) => new Set(prev).add(tag.tag_key))
                }}
              />
            </div>
          </div>
        )
      })}

      {/* Çok çip uyarısı — ENGELLEMEZ, yalnız söyler.
          Ölçüldü (2026-08-03): ortalama 10,25 çip/şarkı. Çok çip = bulanık imza. */}
      {tooManyChips && (
        <p className={styles.warn}>
          {selected.size} çip seçtin. 3-4 çip imzayı daha keskin yapar — yine de kaydedebilirsin.
        </p>
      )}

      {/* Enerji */}
      <div className={styles.facetGroup}>
        <div className={styles.facetHead}>
          <span className={styles.facetLabel}>
            ENERJİ {energy != null && <span className={styles.anchorCount}>{energy}</span>}
          </span>
          <span className={styles.facetQuestion}>Ne kadar yüksek? (1-9 tuşları)</span>
        </div>
        <input
          type="range"
          min={1}
          max={10}
          value={energy ?? 5}
          onChange={(e) => setEnergy(Number(e.target.value))}
          className={styles.slider}
          aria-label="Enerji seviyesi"
        />
      </div>

      {/* Mevsim — TEK kaynak (0203). Çip sözlüğünde karşılığı YOK. */}
      <div className={styles.facetGroup}>
        <div className={styles.facetHead}>
          <span className={styles.facetLabel}>MEVSİM</span>
          <span className={styles.facetQuestion}>Hangi mevsime ait? (opsiyonel)</span>
        </div>
        <div className={styles.chips}>
          {SEASONS.map((s) => (
            <button
              key={s.key}
              type="button"
              onClick={() => setSeason(season === s.key ? null : s.key)}
              className={`${styles.chip} ${season === s.key ? styles.chipActive : ''}`}
              aria-pressed={season === s.key}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Aykırı/köprü */}
      <label className={styles.anchorRow}>
        <input
          type="checkbox"
          checked={isException}
          onChange={(e) => setIsException(e.target.checked)}
        />
        <span>
          <strong>Aykırı / köprü</strong> — genel zevkine uymuyor ama anı değeri ya da yumuşak
          geçiş için burada.
        </span>
      </label>

      {/* Serbest anı — opsiyonel, hiçbir akışı bloklamaz */}
      <div className={styles.facetGroup}>
        <span className={styles.facetLabel}>ANI (opsiyonel)</span>
        <textarea
          value={story}
          onChange={(e) => setStory(e.target.value)}
          placeholder="Sadece gece Ankara'da araba kullanırken…"
          rows={2}
          className={styles.textarea}
        />
      </div>

      <div className={styles.actionRow}>
        <button type="button" className={styles.primaryButton} onClick={save} disabled={saving}>
          {saving ? 'Kaydediliyor…' : isLast ? 'Kaydet' : 'Kaydet ve devam'}
        </button>
        {/* ⚠ role="status" şart: kaydetme sonucu sessizce metin değiştirirse
            ekran okuyucu kullanıcısı işlemin bitip bitmediğini bilemez. */}
        {status && (
          <span className={styles.statusText} role="status">
            {status}
          </span>
        )}
        <span className={styles.shortcuts}>
          <kbd className={styles.kbd}>Enter</kbd> kaydet
          <kbd className={styles.kbd}>Esc</kbd> atla
          <kbd className={styles.kbd}>←→</kbd> gezin
        </span>
      </div>
    </div>
  )
}

/**
 * Panel sonundaki "+ kendi çipin" kutusu.
 *
 * ⚠ `tag_key` üretimini SUNUCU yapar (0203) ve yanıtla geri döner. Burada
 * tahmin edilmez — istemci ile sunucu farklı anahtar üretirse aynı çip iki
 * kez oluşur ve imza bölünür.
 */
function CustomTagInput({
  facet,
  onAdded,
}: {
  facet: TagFacet
  onAdded: (tag: RosettaTag) => void
}) {
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState('')
  const [busy, setBusy] = useState(false)
  // ⚠ Hata SÖYLENİR. Sessizce `return` edilirse kullanıcı "Ekle"ye basar,
  // hiçbir şey olmaz ve nedenini bilmez — bozuk sanır ya da tekrar tekrar
  // dener.
  const [error, setError] = useState<string | null>(null)

  const submit = useCallback(async () => {
    const label = value.trim()
    if (!label || busy) return
    setBusy(true)
    setError(null)
    try {
      const res = await fetch('/api/rosetta/tag', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ label, facet }),
      })
      if (!res.ok) {
        setError('Çip eklenemedi — tekrar dene')
        return
      }
      const json = (await res.json()) as { tag_key: string; label: string }
      onAdded({
        tag_key: json.tag_key,
        facet,
        label: json.label,
        is_system: false,
        signature: null,
        anchor_count: 0,
        computed_at: null,
      })
      setValue('')
      setOpen(false)
    } catch {
      setError('Ağ hatası — tekrar dene')
    } finally {
      setBusy(false)
    }
  }, [value, busy, facet, onAdded])

  if (!open) {
    return (
      <button
        type="button"
        className={`${styles.chip} ${styles.chipAdd}`}
        onClick={() => setOpen(true)}
      >
        + kendi çipin
      </button>
    )
  }

  return (
    <span className={styles.inlineForm}>
      <input
        autoFocus
        value={value}
        maxLength={40}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            void submit()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            setOpen(false)
            setValue('')
          }
        }}
        placeholder="örn. Ankara gecesi"
        className={styles.input}
        aria-label={`${FACET_LABELS[facet]} için yeni çip`}
        aria-invalid={error ? true : undefined}
      />
      <button type="button" className={styles.ghostButton} onClick={submit} disabled={busy}>
        {busy ? '…' : 'Ekle'}
      </button>
      {error && (
        <span className={styles.statusText} role="status">
          {error}
        </span>
      )}
    </span>
  )
}
