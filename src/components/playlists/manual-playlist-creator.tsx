'use client'

import { useState, useMemo, useTransition } from 'react'
import { ListMusic, Check, Loader2, CalendarRange, Sparkles } from 'lucide-react'
import type { Platform } from '@rosso/shared-types'
import styles from './manual-playlist-creator.module.css'

/**
 * Manuel playlist oluşturma (FAZ PLAYLIST) — Canvas yüzeyi (bento).
 * Desktop: solda seçimler, sağda canlı önizleme kartı (isim + meta + Oluştur).
 * Mobil: tek sütun; serbest tarih "Özel aralık" ile açılır (progressive disclosure).
 * En çok dinlenenden aza; isim aralıktan otomatik türetilir.
 */

const TR_MONTHS = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
]

const PLATFORM_LABELS: Record<Platform, { label: string; color: string }> = {
  spotify: { label: 'Spotify', color: '#1DB954' },
  apple_music: { label: 'Apple Music', color: '#FC3C44' },
  yt_music: { label: 'YouTube Music', color: '#FF0000' },
}

const COUNT_OPTIONS = [20, 50, 100]

function iso(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/** Hazır aralıklar — sunucudaki derivePlaylistName ile uyumlu isim üretir. */
function presetRanges(): Array<{ key: string; label: string; from: string; to: string }> {
  const now = new Date()
  const y = now.getUTCFullYear()
  const m = now.getUTCMonth()
  const lastMonth = new Date(Date.UTC(y, m - 1, 1))
  const lastMonthEnd = new Date(Date.UTC(y, m, 0))
  const thisYearStart = new Date(Date.UTC(y, 0, 1))
  const lastYearStart = new Date(Date.UTC(y - 1, 0, 1))
  const lastYearEnd = new Date(Date.UTC(y - 1, 11, 31))
  return [
    { key: 'last_month', label: 'Geçen ay', from: iso(lastMonth), to: iso(lastMonthEnd) },
    { key: 'this_year', label: 'Bu yıl', from: iso(thisYearStart), to: iso(now) },
    { key: 'last_year', label: 'Geçen yıl', from: iso(lastYearStart), to: iso(lastYearEnd) },
  ]
}

/** Sunucudaki derivePlaylistName'in aynadaki hali (önizleme için). */
function previewName(from: string, to: string): string {
  if (!from || !to) return '—'
  const f = new Date(from + 'T00:00:00Z')
  const t = new Date(to + 'T00:00:00Z')
  const lastDay = (yr: number, mo: number) => new Date(Date.UTC(yr, mo, 0)).getUTCDate()
  const sameMonth = f.getUTCFullYear() === t.getUTCFullYear() && f.getUTCMonth() === t.getUTCMonth()
  const sameYear = f.getUTCFullYear() === t.getUTCFullYear()
  if (sameMonth && f.getUTCDate() === 1 && t.getUTCDate() === lastDay(t.getUTCFullYear(), t.getUTCMonth() + 1)) {
    return `${TR_MONTHS[f.getUTCMonth()]} - ${f.getUTCFullYear()}`
  }
  if (sameYear && f.getUTCMonth() === 0 && f.getUTCDate() === 1 && t.getUTCMonth() === 11 && t.getUTCDate() === 31) {
    return String(f.getUTCFullYear())
  }
  const fs = `${f.getUTCDate()} ${TR_MONTHS[f.getUTCMonth()].slice(0, 3)}`
  const ts = `${t.getUTCDate()} ${TR_MONTHS[t.getUTCMonth()].slice(0, 3)} ${t.getUTCFullYear()}`
  return `${fs} - ${ts}`
}

export function ManualPlaylistCreator({ connectedPlatforms }: { connectedPlatforms: Platform[] }) {
  const presets = useMemo(() => presetRanges(), [])
  const [from, setFrom] = useState(presets[0].from)
  const [to, setTo] = useState(presets[0].to)
  const [customOpen, setCustomOpen] = useState(false)
  const [count, setCount] = useState(50)
  const [platforms, setPlatforms] = useState<Platform[]>([])
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<{ ok: boolean; msg: string } | null>(null)

  const name = previewName(from, to)
  const validRange = Boolean(from && to && from <= to)
  const canSubmit = validRange && platforms.length > 0 && count >= 1 && !pending
  const activePreset = presets.find((p) => p.from === from && p.to === to)

  function togglePlatform(p: Platform) {
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]))
  }

  function applyPreset(key: string) {
    const p = presets.find((x) => x.key === key)
    if (p) { setFrom(p.from); setTo(p.to); setCustomOpen(false) }
  }

  function submit() {
    if (!canSubmit) return
    setResult(null)
    startTransition(async () => {
      const res = await fetch('/api/playlists/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, count, platforms }),
      })
      const data = await res.json().catch(() => null)
      if (res.ok && data?.result) {
        const outcomes: Array<{ status: string; error?: string }> = data.result.outcomes
        const okCount = outcomes.filter((o) => o.status !== 'failed').length
        if (okCount === 0) {
          const firstErr = outcomes.find((o) => o.error)?.error
          setResult({ ok: false, msg: `Playlist hiçbir platformda oluşturulamadı${firstErr ? ` (${firstErr})` : ''}` })
        } else {
          setResult({ ok: true, msg: `'${data.result.name}' oluşturuldu — ${okCount} platform` })
        }
      } else {
        setResult({ ok: false, msg: data?.error ?? 'Playlist oluşturulamadı' })
      }
    })
  }

  return (
    <section className={styles.card} aria-label="Manuel playlist oluştur">
      {/* ── Başlık ── */}
      <header className={styles.header}>
        <span className={styles.headerIcon} aria-hidden>
          <ListMusic size={18} strokeWidth={1.5} />
        </span>
        <div className={styles.headerText}>
          <h3 className={styles.title}>Playlist Oluştur</h3>
          <p className={styles.subtitle}>Bir dönemin en çok dinlediklerinden yeni liste</p>
        </div>
      </header>

      {/* ── Bento: sol seçimler · sağ önizleme ── */}
      <div className={styles.body}>
        <div className={styles.form}>
          {/* Dönem */}
          <fieldset className={styles.group}>
            <legend className={styles.legend}>Dönem</legend>
            <div className={styles.chips}>
              {presets.map((p) => {
                const active = !customOpen && activePreset?.key === p.key
                return (
                  <button key={p.key} type="button"
                    className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                    onClick={() => applyPreset(p.key)} aria-pressed={active}>
                    {p.label}
                  </button>
                )
              })}
              <button type="button"
                className={`${styles.chip} ${customOpen ? styles.chipActive : ''}`}
                onClick={() => setCustomOpen((v) => !v)} aria-expanded={customOpen}>
                <CalendarRange size={14} strokeWidth={1.5} aria-hidden />
                Özel
              </button>
            </div>

            {customOpen && (
              <div className={styles.dateRow}>
                <label className={styles.dateField}>
                  <span className={styles.label}>Başlangıç</span>
                  <input type="date" className={styles.dateInput} value={from} max={to}
                    onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label className={styles.dateField}>
                  <span className={styles.label}>Bitiş</span>
                  <input type="date" className={styles.dateInput} value={to} min={from}
                    onChange={(e) => setTo(e.target.value)} />
                </label>
              </div>
            )}
            {!validRange && <p className={styles.warn}>Başlangıç tarihi bitişten sonra olamaz.</p>}
          </fieldset>

          {/* Şarkı sayısı */}
          <fieldset className={styles.group}>
            <legend className={styles.legend}>Şarkı sayısı</legend>
            <div className={styles.chips}>
              {COUNT_OPTIONS.map((n) => (
                <button key={n} type="button"
                  className={`${styles.chip} ${count === n ? styles.chipActive : ''}`}
                  onClick={() => setCount(n)} aria-pressed={count === n}>
                  {n}
                </button>
              ))}
              <label className={styles.numWrap}>
                <span className="sr-only">Özel şarkı sayısı</span>
                <input type="number" min={1} max={500} value={count}
                  className={styles.numInput}
                  onChange={(e) => setCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))} />
              </label>
            </div>
          </fieldset>

          {/* Platform */}
          <fieldset className={styles.group}>
            <legend className={styles.legend}>Nereye yazılsın?</legend>
            {connectedPlatforms.length === 0 ? (
              <p className={styles.warn}>Playlist yazmak için en az bir platform bağlamalısın.</p>
            ) : (
              <div className={styles.chips}>
                {connectedPlatforms.map((p) => {
                  const meta = PLATFORM_LABELS[p]
                  const active = platforms.includes(p)
                  return (
                    <button key={p} type="button"
                      className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                      onClick={() => togglePlatform(p)} aria-pressed={active}>
                      <span className={styles.dot} style={{ background: meta.color }} aria-hidden />
                      {meta.label}
                      {active && <Check size={14} strokeWidth={2} aria-hidden />}
                    </button>
                  )
                })}
              </div>
            )}
          </fieldset>
        </div>

        {/* ── Canlı önizleme kartı ── */}
        <aside className={styles.preview} aria-live="polite">
          <div className={styles.previewArt} aria-hidden>
            <Sparkles size={22} strokeWidth={1.5} />
          </div>
          <span className={styles.previewEyebrow}>Önizleme</span>
          <p className={styles.previewName}>{name}</p>
          <ul className={styles.previewMeta}>
            <li><strong>{count}</strong> şarkı · çoktan aza</li>
            <li>
              {platforms.length === 0
                ? 'Platform seçilmedi'
                : platforms.map((p) => PLATFORM_LABELS[p].label).join(' · ')}
            </li>
          </ul>

          <button type="button" className={styles.submit} disabled={!canSubmit} onClick={submit}>
            {pending
              ? <><Loader2 size={16} className={styles.spin} aria-hidden /> Oluşturuluyor…</>
              : 'Oluştur'}
          </button>

          {result && (
            <p className={`${styles.result} ${result.ok ? styles.resultOk : styles.resultErr}`} role="status">
              {result.msg}
            </p>
          )}
        </aside>
      </div>
    </section>
  )
}
