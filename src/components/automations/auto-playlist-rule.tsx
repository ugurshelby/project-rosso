'use client'

import { useState, useTransition } from 'react'
import styles from '@/app/(dashboard)/playlists/create/automations.module.css'

/**
 * AutoPlaylistRule — tek bileşen, hem aylık hem yıllık kuralı yönetir
 * (FAZ AUTO-PL-V2, 2026-07-21).
 *
 * Denetim bulgusu: yıllık motor (`top_year`) zaten yazılmıştı ve canlı veriyle
 * doğru çalışıyordu; eksik olan tek şey UI'nın onu kullanıcıya sunmamasıydı.
 * Bu bileşen `variant` ile ikisini de tek koddan üretir — aylık için önceki
 * tek-amaçlı bileşenle birebir aynı davranış korunur.
 *
 * Efendim kararı (2026-07-21): yıllık = geleneksel Ocak ritmi. Temmuz'da açan
 * kullanıcı "kaydettim ama boş" sanmasın diye yıllıkta "Ocak'ta üretilir" notu
 * görünür.
 */
export interface AutoPlaylistRuleData {
  id?: string
  rule_type: string
  track_count: 20 | 50 | 100
  target_platforms: string[]
  enabled: boolean
  last_run_at?: string | null
  /**
   * Sıralama ölçütü (migration 0278). Efendim'in kararı (P4.1): kullanıcı
   * "en çok dinleme mi en çok süre mi" seçebilmeli. Varsayılan `plays` —
   * eski davranış, mevcut kuralların listesi değişmez.
   *
   * Ölçüldü (2026-08-15): ikisi gerçekten farklı liste üretiyor —
   * çalma sayısı → "Dance Up · Sun · Lose My Mind",
   * süre → "Ara Beni Lütfen · Dance Up · Smooth Operator".
   */
  sort_by?: 'plays' | 'duration'
}

interface Props {
  variant: 'monthly' | 'yearly'
  initialRule: AutoPlaylistRuleData | null
}

const TRACK_COUNT_OPTIONS: Array<20 | 50 | 100> = [20, 50, 100]

const SORT_OPTIONS = [
  { value: 'plays', label: 'Most plays' },
  { value: 'duration', label: 'Most time' },
] as const satisfies ReadonlyArray<{ value: 'plays' | 'duration'; label: string }>

const PLATFORM_OPTIONS = [
  { value: 'spotify', label: 'Spotify', color: '#1DB954' },
] as const

const VARIANT_CONFIG = {
  monthly: {
    ruleType: 'top_month',
    title: 'Monthly top playlist',
    subtitle: "Her ayın 1'inde çalışır — bir önceki ayın en çok dinlenenleri",
    // Örnek isim: bir önceki ay (jenerik, canlı hesap değil — yalnız önizleme).
    previewName: 'May 2026',
    previewWhen: "on the 1st of each month",
    toggleAria: 'Turn monthly playlist automation on/off',
    note: null as string | null,
  },
  yearly: {
    ruleType: 'top_year',
    title: 'Yearly top playlist',
    subtitle: 'Her Ocak ayında çalışır — bir önceki yılın en çok dinlenenleri',
    previewName: '2025',
    previewWhen: 'every January',
    toggleAria: 'Turn yearly playlist automation on/off',
    // Efendim kararı: Wrapped ritmi. Yıl ortasında açan kullanıcı Ocak'a kadar
    // üretim görmez — bu notla "kaydettim ama boş" hissi telafi edilir.
    note: 'Yıllık liste yalnız Ocak ayında üretilir. Şimdi açsan bile ilk liste bir sonraki Ocak’da oluşur.',
  },
} as const

export function AutoPlaylistRule({ variant, initialRule }: Props) {
  const cfg = VARIANT_CONFIG[variant]
  const [rule, setRule] = useState<AutoPlaylistRuleData>(
    initialRule ?? {
      rule_type: cfg.ruleType,
      track_count: 50,
      target_platforms: [],
      enabled: false,
      sort_by: 'plays',
    },
  )
  const [isSaving, startSaving] = useTransition()
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null)

  async function save(patch: Partial<AutoPlaylistRuleData>) {
    const next = { ...rule, ...patch }
    setRule(next)

    if (next.target_platforms.length === 0) return

    startSaving(async () => {
      const res = await fetch('/api/automations/playlist-rule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rule_type: cfg.ruleType,
          track_count: next.track_count,
          target_platforms: next.target_platforms,
          enabled: next.enabled,
          sort_by: next.sort_by ?? 'plays',
        }),
      })
      if (res.ok) {
        setFeedback({ ok: true, msg: 'Kaydedildi' })
        setTimeout(() => setFeedback(null), 2000)
      } else {
        setFeedback({ ok: false, msg: 'Kaydedilemedi, tekrar dene' })
      }
    })
  }

  function togglePlatform(platform: string) {
    const platforms = rule.target_platforms.includes(platform)
      ? rule.target_platforms.filter((p) => p !== platform)
      : [...rule.target_platforms, platform]
    save({ target_platforms: platforms })
  }

  return (
    <div className={styles.card}>
      {/* Header — title + toggle */}
      <div className={styles.cardHeader}>
        <div className={styles.cardHeaderLeft}>
          <h3 className={styles.cardTitle}>{cfg.title}</h3>
          <p className={styles.cardSubtitle}>{cfg.subtitle}</p>
        </div>

        <label className={styles.toggle} aria-label={cfg.toggleAria}>
          <input name="autoPlaylistEnabled"
            type="checkbox"
            className={styles.toggleInput}
            checked={rule.enabled}
            onChange={(e) => save({ enabled: e.target.checked })}
            disabled={isSaving}
          />
          <div className={styles.toggleTrack} />
          <div className={styles.toggleThumb} />
        </label>
      </div>

      {/* Content — disabled when off */}
      <div className={`${styles.fieldGroup} ${rule.enabled ? '' : styles.disabled}`}>
        {/* Yıllık için Ocak notu (aylıkta null) */}
        {cfg.note && rule.enabled && (
          <p className={styles.hintText}>{cfg.note}</p>
        )}

        {/* Track count */}
        <div>
          <span className={styles.fieldLabel}>Track count</span>
          <div className={styles.chipGroup}>
            {TRACK_COUNT_OPTIONS.map((n) => (
              <button
                key={n}
                onClick={() => save({ track_count: n })}
                className={`${styles.chip} ${rule.track_count === n ? styles.chipActive : ''}`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        {/* Sıralama ölçütü (migration 0278 · Efendim'in P4.1 tarifi).
            Aynı dönemde iki ölçüt FARKLI liste üretir: 2 dakikalık bir şarkıyı
            40 kez çalmak "çalma sayısı"nda zirve, "time"de orta sıradır. */}
        <div>
          <span className={styles.fieldLabel}>Sort by</span>
          <div className={styles.chipGroup} role="radiogroup" aria-label="Sort measure">
            {SORT_OPTIONS.map((o) => {
              const secili = (rule.sort_by ?? 'plays') === o.value
              return (
                <button
                  key={o.value}
                  type="button"
                  role="radio"
                  aria-checked={secili}
                  onClick={() => save({ sort_by: o.value })}
                  className={`${styles.chip} ${secili ? styles.chipActive : ''}`}
                >
                  {o.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* Platform */}
        <div>
          <span className={styles.fieldLabel}>Hedef platformlar</span>
          <div className={styles.chipGroup}>
            {PLATFORM_OPTIONS.map(({ value, label, color }) => {
              const active = rule.target_platforms.includes(value)
              return (
                <button
                  key={value}
                  onClick={() => togglePlatform(value)}
                  className={`${styles.chip} ${active ? styles.chipActive : ''}`}
                >
                  <span
                    className={styles.platformDot}
                    style={{ background: color }}
                    aria-hidden
                  />
                  {label}
                </button>
              )
            })}
          </div>
          {rule.target_platforms.length === 0 && (
            <p className={styles.hintText}>Pick at least one platform</p>
          )}
        </div>

        {/* Name preview */}
        <div>
          <span className={styles.fieldLabel}>Name format</span>
          <div className={styles.previewRow}>
            <span className={styles.previewLabel}>Example</span>
            <span className={styles.previewValue}>{cfg.previewName}</span>
            <span className={styles.previewSoon}>{cfg.previewWhen}</span>
          </div>
        </div>

        {/* Last run */}
        {rule.last_run_at && (
          <p className={styles.hintText}>
            Son çalışma:{' '}
            {new Date(rule.last_run_at).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        )}
      </div>

      {/* Feedback */}
      {feedback && (
        <p className={`${styles.feedback} ${feedback.ok ? styles.feedbackOk : styles.feedbackErr}`}>
          {feedback.msg}
        </p>
      )}
    </div>
  )
}
