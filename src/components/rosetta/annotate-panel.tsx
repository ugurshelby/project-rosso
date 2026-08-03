'use client'

import { useCallback, useMemo, useState } from 'react'
import type { RosettaAnnotation, RosettaTag, Season, TagFacet } from '@/lib/rosetta/types'
import { FACET_LABELS } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Etiketleme paneli — Rosetta'nın asıl giriş yüzeyi.
 *
 * Düşük sürtünme kuralı (plan §6.2):
 *  - Tek dokunuş = çip seç · Yıldız = mihenk taşı
 *  - Serbest metin her zaman opsiyonel, hiçbir akışı bloklamaz
 *  - Kaydet → sıradaki karta geç (klavye: Enter kaydet, Esc atla)
 *
 * ⚠ MİHENK TAŞI kritik: imza yalnız `is_anchor` işaretli şarkılardan çıkar
 * (0197). Audio Features olmadığı için sistemin "kirli gitar nedir" sorusuna
 * verebileceği tek cevap kullanıcının işaretlediği örneklerdir.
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

  const facets = useMemo(() => Object.keys(FACET_LABELS) as TagFacet[], [])
  const isLast = index === targets.length - 1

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

      {/* Mihenk taşı — imzayı besleyen tek şey, bu yüzden en üstte */}
      {targetType === 'track' && (
        <label className={styles.anchorRow}>
          <input
            type="checkbox"
            checked={isAnchor}
            onChange={(e) => setIsAnchor(e.target.checked)}
          />
          <span>
            <strong>Mihenk taşı</strong> — bu şarkı seçtiğin etiketlerin <em>tanımı</em> olsun.
            Sistem &quot;kirli gitar nedir&quot; sorusunu yalnız bu örneklerden öğrenir.
          </span>
        </label>
      )}

      {/* Çip panelleri */}
      {facets.map((facet) => {
        const list = tagsByFacet[facet]
        if (!list?.length) return null
        return (
          <div key={facet} className={styles.facetGroup}>
            <span className={styles.facetLabel}>{FACET_LABELS[facet].toUpperCase()}</span>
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
            </div>
          </div>
        )
      })}

      {/* Enerji */}
      <div className={styles.facetGroup}>
        <span className={styles.facetLabel}>
          ENERJİ {energy != null && <span className={styles.anchorCount}>{energy}</span>}
        </span>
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

      {/* Mevsim */}
      <div className={styles.facetGroup}>
        <span className={styles.facetLabel}>MEVSİM</span>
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
        {status && <span className={styles.statusText}>{status}</span>}
      </div>
    </div>
  )
}
