'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './mood-card.module.css'

/**
 * A13.1 — "Duygu Profili" kartı (P6, 2026-08-02).
 * Otorite: docs/design/katmanlar/recap-journey-design.md
 *
 * ── VERİ NEREDEN ───────────────────────────────────────────────────────────
 * `mood_profile` RPC (migration 0191) — `play_events` + `tracks.genres`.
 * ⚠ Spotify'ın Wrapped sayısı KOPYALANMIYOR (plan şartı); Wrapped yalnız
 * kalibrasyon referansıydı. Kalibrasyon hatası ort. 2,62 puan.
 *
 * ── TASARIM KARARLARI ──────────────────────────────────────────────────────
 * · 1:1 kilidi kutsal — Kart 3/4'teki kırpılma hatası tekrarlanmaz
 * · Ellipsis YASAK: dört etiket sabit ve kısa, sarma yok
 * · Dikey yazım YASAK
 * · **Yorum cümlesi YOK** (§Kalıcı felsefe): "Bu yıl hüzünlüydün" demiyoruz.
 *   Dört oran gösteriliyor, anlamı okuyan kurar.
 * · Baskın duygu büyük yazılır — ama SIFAT olarak değil, ÖLÇÜM olarak.
 *
 * ── RENK ───────────────────────────────────────────────────────────────────
 * Dört duygu accent'ten türetilen TONLARLA ayrışır (`color-mix`), yeni renk
 * icat edilmez. İlk yazımda dört ham hex kullanmıştım; müfettiş denetiminde
 * yakalandı — dashboard-design.md §3.6 kategori renklerini sabit altıyla
 * sınırlıyor ve bu katmanın tek diğer grafik kartı (soundscape) da accent
 * + color-mix deseninde.
 */

export interface MoodData {
  party: number
  love: number
  sad: number
  angry: number
  /** Hiçbir duyguya girmeyen pay — gösterilmez ama toplamı dürüst tutar. */
  unclassified: number
}

/** Etiketler kısa ve Türkçe. Uzun etiket sarmaya zorlar → ellipsis riski. */
const MOODS = [
  { key: 'party', label: 'COŞKU', className: 'party' },
  { key: 'love', label: 'SEVGİ', className: 'love' },
  { key: 'sad', label: 'HÜZÜN', className: 'sad' },
  { key: 'angry', label: 'ÖFKE', className: 'angry' },
] as const

export function MoodCard({ data }: { data: MoodData }) {
  const reduced = useReducedMotion()

  const values = MOODS.map((m) => ({ ...m, value: data[m.key] }))
  // Barları en büyükten sırala: göz önce baskın duyguyu görsün.
  const sorted = [...values].sort((a, b) => b.value - a.value)
  const dominant = sorted[0]
  // Bar genişliği en büyüğe göre normalize — hepsi %30 civarındaysa
  // hamlaşmasın, fark görünsün.
  const max = Math.max(...values.map((v) => v.value), 1)

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

  return (
    <div className={styles.frame}>
      <div className={styles.glow} />

      <div className={styles.content}>
        <motion.div
          className={styles.head}
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>DİNLEDİĞİN DUYGULAR</span>
          {/* Baskın duygu: sıfat değil ölçüm. "Coşkuluydun" demiyoruz. */}
          <p className={styles.dominant}>{dominant.label}</p>
          <p className={styles.dominantPct}>
            <span className={styles.pctNum}>{dominant.value.toFixed(0)}</span>
            <span className={styles.pctSign}>%</span>
          </p>
        </motion.div>

        <div className={styles.bars}>
          {sorted.map((m, i) => (
            <motion.div
              key={m.key}
              className={styles.row}
              initial={reduced ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={reduced ? { duration: 0 } : { ...spring, delay: 0.05 * (i + 1) }}
            >
              <span className={styles.label}>{m.label}</span>
              <span className={styles.track}>
                <motion.span
                  className={`${styles.fill} ${styles[m.className]}`}
                  initial={reduced ? false : { scaleX: 0 }}
                  animate={{ scaleX: Math.max(m.value / max, 0.02) }}
                  transition={
                    reduced
                      ? { duration: 0 }
                      : { ...spring, delay: 0.08 * (i + 1) }
                  }
                />
              </span>
              <span className={styles.value}>{m.value.toFixed(0)}%</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
