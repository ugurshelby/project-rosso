'use client'

import { motion, useReducedMotion } from 'motion/react'
import './recap-card-atmosphere.css'
import styles from './soundscape-card.module.css'

/**
 * Kart 8 — "The Soundscape Horizon" (Plan 01 §5.4, FAZ R1.6, 2026-07-25).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · Klasik saat kadranı/bar grafik REDDEDİLİR — zaman bir "ufuk çizgisi"
 *   · Ufuk çizgisinin üstünde/altında yoğun saatler ışık sütunu olarak yükselir
 *   · Sütunlar düz renk DEĞİL — glassmorphic panel (backdrop blur + saturate)
 *   · Sol üstte devasa saat aralığı (02:00 — 04:00) asimetrik
 *   · YORUM YASAĞI: "gece kuşusun" yok — yalnız ham saat + Geist Mono
 *     atmosferik etiket (MIDNIGHT REVERB / DAWN BREAK) zirve saatten deterministik
 *
 * Veri: worker `soundscape` payload'ı (migration 0131 RPC) — 24 saatlik `hourly`
 * dizisi + `peak_hour`. Boşsa kart hiç basılmaz (deck atlar).
 */
export interface SoundscapeData {
  /** 0..23 saat başına çalma (24 eleman). */
  hourly: number[]
  /** En yoğun saat (0..23). */
  peakHour: number
}

/** İki haneli saat etiketi. */
function hh(h: number): string {
  return `${String(((h % 24) + 24) % 24).padStart(2, '0')}:00`
}

/**
 * Zirve saatin atmosferik etiketi — ham saatten DETERMİNİSTİK (§5.4.3).
 * Kişilik yorumu değil, zaman diliminin adı.
 */
function atmosphereLabel(peak: number): string {
  if (peak >= 0 && peak < 5) return 'MIDNIGHT REVERB'
  if (peak >= 5 && peak < 8) return 'DAWN BREAK'
  if (peak >= 8 && peak < 12) return 'MORNING STATIC'
  if (peak >= 12 && peak < 17) return 'AFTERNOON DRIFT'
  if (peak >= 17 && peak < 21) return 'GOLDEN HOUR'
  return 'NIGHT SHIFT'
}

export function SoundscapeCard({ data }: { data: SoundscapeData }) {
  const reduced = useReducedMotion()

  // 24 saati güvene al: eksikse 0'la doldur, fazlaysa kırp.
  const hours = Array.from({ length: 24 }, (_, i) => Math.max(0, data.hourly[i] ?? 0))
  const max = Math.max(1, ...hours)

  // Zirve etrafında ±1 saatlik pencere → "02:00 — 04:00" aralığı.
  const peak = ((data.peakHour % 24) + 24) % 24
  const rangeStart = hh(peak - 1)
  const rangeEnd = hh(peak + 1)

  return (
    <div className={`${styles.frame} recap-atmosphere`}>
      {/* Sol üst: devasa saat aralığı + atmosferik etiket (asimetrik). */}
      <motion.div
        className={styles.head}
        initial={reduced ? false : { opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={
          reduced ? { duration: 0 } : { type: 'spring', stiffness: 120, damping: 22 }
        }
      >
        <span className={styles.eyebrow}>EN YOĞUN SAATLERİN</span>
        <p className={styles.range}>
          {rangeStart}
          <span className={styles.rangeDash}>—</span>
          {rangeEnd}
        </p>
        <span className={styles.atmosphere}>{atmosphereLabel(peak)}</span>
      </motion.div>

      {/* Ufuk çizgisi + ışık sütunları (glass waveform).
          `--peak-ratio`: zirve sütununun yatay konumu, 0..1 oran. 24 sütun
          eşit bölüşüyor, h'inci sütunun merkezi (h + 0.5) / 24. Ufuk halesi
          bu noktaya oturur (H-FAZ 3) — göz zirveyi aramadan bulur.
          Oran olarak veriliyor ki CSS padding'i hesaba katabilsin. */}
      <div
        className={styles.horizon}
        style={{ '--peak-ratio': (peak + 0.5) / 24 } as React.CSSProperties}
        aria-hidden
      >
        <div className={styles.horizonLine} />
        <div className={styles.horizonGlow} />
        <div className={styles.columns}>
          {hours.map((v, h) => {
            const ratio = v / max
            return (
              <motion.span
                key={h}
                className={`${styles.column} ${h === peak ? styles.columnPeak : ''}`}
                style={{ '--h': ratio } as React.CSSProperties}
                initial={reduced ? false : { scaleY: 0 }}
                animate={{ scaleY: 1 }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 260, damping: 30, delay: h * 0.012 }
                }
              />
            )
          })}
        </div>
        {/* Saat kılavuzu — 00 · 06 · 12 · 18 (Geist Mono, sessiz). */}
        <div className={styles.ticks}>
          <span>00</span>
          <span>06</span>
          <span>12</span>
          <span>18</span>
        </div>
      </div>
    </div>
  )
}
