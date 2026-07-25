'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './year-matrix-card.module.css'

/**
 * Kart 9 — "The Grid Matrix Poster" / Bento Brutalism (Plan 01 §5.5, 2026-07-25).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · Yıllık final verileri (Dakika · Zirve Gün · Keşif · Streak) form/tablo
 *     GİBİ değil, lüks moda dergisi manifestosu gibi "kutu çizgisiz" sunulur
 *   · Kart 2'nin AKSİNE: ayraç/kutu çizgisi YOK — güç cesur boşluktan gelir
 *   · Masaüstü: görünmez 2×2 grid, hücreler dış köşelere itilir → orta boşluk
 *     bir "artı" gibi belirginleşir
 *   · 100dvh + overflow:hidden (taşma riski en yüksek kart)
 *   · Zemin: yumuşak gradient doku, off-white metin (Dark Mode First kontrast)
 *
 * ── Veri kaynağı (§1.5) ──
 * Yeni payload alanı GEREKTİRMEZ — mevcut kartların (manifesto/discovery/streak/
 * peakDay) verisini tek postere toplar. Eksik alanlar "—" ile basılır, kart
 * yine 4 köşeyi doldurur.
 */
export interface YearMatrixData {
  minutes: number | null
  /**
   * En çok keşif yapılan aydaki YENİ sanatçı sayısı (ham) — discovery
   * payload'ından doğrudan gelir.
   *
   * ⚠ 2026-07-25 (öz-denetim düzeltmesi): burada önce `discoveryRate` vardı ve
   * `discovery.new_artists / manifesto.artists` ile hesaplanıyordu — ama
   * `discovery.new_artists` bir AYIN sayısı (Kart 5, en çok keşif ayı),
   * `manifesto.artists` ise YILLIK toplam. Ayı yıla bölmek anlamsız bir oran
   * (%1.5 gibi) üretiyordu. Ham sayıya çevrildi: yanıltmaz, doğru.
   */
  newArtists: number | null
  streakDays: number | null
  /** Zirve gün etiketi (ör. "15 MART") — hazırsa. */
  peakDayLabel: string | null
}

const nf = new Intl.NumberFormat('tr-TR')

function fmt(v: number | null): string {
  return v === null ? '—' : nf.format(v)
}

export function YearMatrixCard({ data }: { data: YearMatrixData }) {
  const reduced = useReducedMotion()

  const cells: Array<{ label: string; value: string; unit?: string; pos: string }> = [
    { label: 'TOPLAM', value: fmt(data.minutes), unit: 'DAKİKA', pos: styles.tl! },
    {
      label: 'EN ÇOK KEŞİF',
      value: fmt(data.newArtists),
      unit: data.newArtists === null ? undefined : 'YENİ SANATÇI',
      pos: styles.tr!,
    },
    { label: 'EN UZUN SERİ', value: fmt(data.streakDays), unit: 'GÜN', pos: styles.bl! },
    { label: 'ZİRVE GÜN', value: data.peakDayLabel ?? '—', pos: styles.br! },
  ]

  return (
    <div className={styles.frame}>
      <div className={styles.texture} aria-hidden />
      <div className={styles.grid}>
        {cells.map((c, i) => (
          <motion.div
            key={c.label}
            className={`${styles.cell} ${c.pos}`}
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 380, damping: 34, delay: i * 0.06 }
            }
          >
            <span className={styles.label}>{c.label}</span>
            <p className={styles.value}>
              {c.value}
              {c.unit && <span className={styles.unit}>{c.unit}</span>}
            </p>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
