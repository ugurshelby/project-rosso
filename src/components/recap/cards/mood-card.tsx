'use client'

import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import styles from './mood-card.module.css'

export interface MoodData {
  party: number
  love: number
  sad: number
  angry: number
  unclassified: number
}

/**
 * Kart 9 — Duygu spektrumu.
 *
 * Efendim (2026-08-11): *"Kart 9 yeniden gözden geçirilmeli, sinematik
 * estetik ve anlamı veren bir tasarım istiyorum."*
 *
 * Fikir tek cümle: **yılın duygusal spektrumu, tek bir ışık sütunu olarak.**
 * Dört ayrı daire yerine tek sütun; her duygu payı kadar yer kaplıyor, yani
 * oran YÜZDE OKUNMADAN görülüyor. Baskın duygu hem sütunun en geniş bandı
 * hem de kartın başlığı olur; sahnenin atmosferi de onun rengine boyanır.
 *
 * 🚫 Yorum cümlesi yok (§1 felsefe kararı — kural-tabanlı "hikâye" metni
 *    bu katmana girmez). Anlam kompozisyondan gelir.
 * 🚫 Progress bar yok (Efendim'in özgün şartı): dolu/boş track ikilisi
 *    değil, kesintisiz bir spektrum.
 *
 * ⚠ Renkler `--accent`'ten TÜRETİLİR (hue kaydırma), hardcoded hex yok —
 *   palet tek kalır ama dört duygu birbirinden ayrışır. Eski hâlde dördü
 *   de aynı mor aileden geliyordu ve ayırt edilemiyorlardı.
 */

/**
 * Duygu → etiket + renk.
 *
 * ⚠ `oklch(from var(--accent) …)` (göreli renk sözdizimi) DENENDİ ve
 *   VAZGEÇİLDİ: projede hiç kullanılmamış ve `browserslist` tanımı yok.
 *   Desteklenmeyen bir tarayıcıda tüm bildirim geçersiz olur, yani dört
 *   bant birden RENKSİZ kalırdı — sessiz kırık. Bunun yerine paletin
 *   kendi OKLCH ekseninde açıkça yazılmış değerler kullanılıyor:
 *   aynı L/C ailesinden, yalnız hue ayrışıyor.
 *
 *   Hardcoded HEX yok — hepsi OKLCH, paletin dili.
 *
 * 🔴 KONTRAST ÖLÇÜLDÜ (2026-08-11). İlk denemede renkler daha parlaktı
 *    ve MOBİLDE beyaz metinle sınıfta kalıyordu (COŞKU **2,15:1**,
 *    eşik 4,5:1). Değerler düşürüldü; mobil ile aynı dört renk
 *    kullanılıyor ki iki yüzey ayrışmasın.
 *
 *    Web'de bantlar `--bg` üstüne `color-mix` ile biniyor, bu yüzden
 *    efektif kontrast daha da yüksek çıkıyor (ölçüldü, beyaz metin):
 *      COŞKU 8,67:1 · SEVGİ 10,61:1 · HÜZÜN 10,90:1 · ÖFKE 11,13:1
 *    Bant sonunda (%34 opaklık) hepsi 12,7:1 üstü.
 *
 * ⚠ Bu OKLCH değerleri mobildeki RGB karşılıklarından **ters dönüşümle**
 *   hesaplandı, gözle seçilmedi. İlk yazımda yaklaşık değer kullanmıştım
 *   ve iki yüzey arasında 17-19 kanal fark çıktı (ölçüldü) — 10 Ağustos'ta
 *   marka morunu 8,7 derece kaydıran hatanın aynı sınıfı. Şimdi fark ~0.
 */
const MOODS = [
  { key: 'party' as const, label: 'COŞKU', color: 'oklch(54.4% 0.106 71.0)' },
  { key: 'love' as const, label: 'SEVGİ', color: 'oklch(49.1% 0.152 8.1)' },
  { key: 'sad' as const, label: 'HÜZÜN', color: 'oklch(45.3% 0.098 258.3)' },
  { key: 'angry' as const, label: 'ÖFKE', color: 'oklch(47.3% 0.154 29.1)' },
] as const

/** Payı çok küçük bantta etiket sığmaz; yalnız yüzde gösterilir. */
const INCE_ESIK = 8

export function MoodCard({ data }: { data: MoodData }) {
  const reduced = useReducedMotion()

  const sirali = MOODS.map((m) => ({ ...m, value: data[m.key] })).sort(
    (a, b) => b.value - a.value,
  )
  const dominant = sirali[0]!

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 320, damping: 32 } as const)

  return (
    <div
      className={styles.frame}
      style={{ '--mood-dominant': dominant.color } as CSSProperties}
    >
      <div className={styles.atmosphere} aria-hidden />

      <div className={styles.content}>
        <motion.div
          className={styles.head}
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>dinlediğin duygular</span>
          <h2 className={styles.dominantName}>{dominant.label}</h2>
          <span className={styles.dominantShare}>
            yılın %{dominant.value.toFixed(0)}&apos;i
          </span>
        </motion.div>

        {/* Spektrum: bantlar payları oranında yer kaplar.
            Ekran okuyucu için liste semantiği korunur. */}
        <motion.ul
          className={styles.spectrum}
          initial={reduced ? false : { opacity: 0, scaleY: 0.92 }}
          animate={{ opacity: 1, scaleY: 1 }}
          transition={reduced ? { duration: 0 } : { ...spring, delay: 0.08 }}
          aria-label="Duygu dağılımı"
        >
          {sirali.map((m) => (
            <li
              key={m.key}
              className={styles.band}
              data-ince={m.value < INCE_ESIK ? 'true' : undefined}
              style={
                {
                  // `flex` payı: çok küçük değerler tamamen kaybolmasın diye
                  // taban pay verilir (aksi halde %1'lik bant 0px olur).
                  '--share': Math.max(m.value, 4),
                  '--band-color': m.color,
                } as CSSProperties
              }
            >
              <span className={styles.bandLabel}>{m.label}</span>
              <span className={styles.bandValue}>{m.value.toFixed(0)}%</span>
            </li>
          ))}
        </motion.ul>

        {data.unclassified > 0 ? (
          <p className={styles.foot}>
            %{data.unclassified.toFixed(0)} sınıflandırılamadı
          </p>
        ) : (
          <p className={styles.foot} aria-hidden />
        )}
      </div>
    </div>
  )
}
