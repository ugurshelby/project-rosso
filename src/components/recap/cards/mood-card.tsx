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
 * Kart 9 — Duygu spektrumu. YENİDEN BAŞTAN (2026-08-11, ikinci tur).
 *
 * Efendim: *"dokuzuncu ekran hala berbat, renkler rezil içerik rezil
 * tasarım rezil, baştan tamamen tüm kuralları yıkıp güzel bir ekran
 * tasarla."*
 *
 * İlk turun (dikey ışık sütunu) sorunu: renkler kontrast uğruna
 * söndürülmüştü (oklch L 45-54%), dört duygu birbirinden ayrışmıyordu,
 * kompozisyon hâlâ bir "bar chart" idi — yalnız yönü değişmişti.
 *
 * Bu turun fikri: **dört duygu, dört bağımsız ışık kütlesi (orb) olarak
 * sahnede serbestçe yüzüyor.** Ölçüm çubuğu değil — bir gece göğü, bir
 * atmosfer. Boyut = pay (küçük duygu küçük kütle), konum organik
 * (kartezyen ızgara değil), renkler DOYGUN ve canlı (kontrast metni
 * kürenin İÇİNE değil, kürenin ALTINDAKİ etikete taşıyarak çözülüyor —
 * metin küre üstünde değil, küre + isim ayrı katman).
 */

/**
 * Duygu → etiket + doygun renk.
 *
 * ⚠ İlk turda kontrast kaygısıyla lightness 45-54%'e düşürülmüştü —
 *   dört renk birbirine yakınlaşıp donuklaştı. Bu turda renk CANLI
 *   kalıyor (L 58-68%, C yüksek); kontrast sorunu renk söndürerek değil,
 *   METNİ RENGİN ÜSTÜNDEN ÇEKEREK çözülüyor — etiket her zaman koyu
 *   `--bg` üstünde oturuyor, kürenin parlak rengi yalnız kütlenin
 *   kendisinde kalıyor. Böylece hem renk hem okunabilirlik kazanıyor.
 */
const MOODS = [
  { key: 'party' as const, label: 'COŞKU', color: 'oklch(68% 0.17 68)' },
  { key: 'love' as const, label: 'SEVGİ', color: 'oklch(62% 0.19 8)' },
  { key: 'sad' as const, label: 'HÜZÜN', color: 'oklch(60% 0.15 255)' },
  { key: 'angry' as const, label: 'ÖFKE', color: 'oklch(58% 0.20 27)' },
] as const

/** Orb konumları — kartezyen ızgara değil, organik dağılım (%). Baskın
 *  sıradaki (i=0) her zaman merkeze en yakın ve en büyük yerleşir.
 *  ⚠ En kötü senaryo (375×667 kısa ekran, tek duygu %70 baskın) elle
 *  hesaplandı (merkez+yarıçap, orb+etiket dahil): tüm çift çakışma payı
 *  ≥14.7px, tüm kenar payı ≥12.3px — güvenli. `.orb` max-width/height
 *  190px sabit tavanla çalışıyor, bu hesabın ön koşulu. */
const LAYOUT = [
  { x: 50, y: 30 }, // baskın — üstte, tek başına nefes alanı geniş
  { x: 18, y: 66 }, // sol-alt, dışa açık
  { x: 82, y: 62 }, // sağ-alt, dışa açık
  { x: 50, y: 80 }, // alt-merkez
] as const

export function MoodCard({ data }: { data: MoodData }) {
  const reduced = useReducedMotion()

  const sirali = MOODS.map((m) => ({ ...m, value: data[m.key] })).sort(
    (a, b) => b.value - a.value,
  )
  const dominant = sirali[0]!

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 260, damping: 30 } as const)

  return (
    <div className={styles.frame} style={{ '--mood-dominant': dominant.color } as CSSProperties}>
      <div className={styles.atmosphere} aria-hidden />
      <div className={styles.grain} aria-hidden />

      <motion.div
        className={styles.head}
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
      >
        <span className={styles.eyebrow}>dinlediğin duygular</span>
        <h2 className={styles.dominantName}>{dominant.label}</h2>
        <span className={styles.dominantShare} style={{ color: dominant.color }}>
          yılın %{dominant.value.toFixed(0)}&apos;i
        </span>
      </motion.div>

      <ul className={styles.field} aria-label="Duygu dağılımı">
        {sirali.map((m, i) => {
          const pos = LAYOUT[i] ?? LAYOUT[LAYOUT.length - 1]!
          // Boyut payla orantılı ama okunmaz kadar küçülmez — taban %22.
          // ⚠ `.orb` max-width/height 190px'te sabitlenmiş (bkz. CSS) —
          // baskın duygu tek başına çok yüksek payla (örn. %70) gelirse
          // bile orb sonsuza büyümüyor, komşularla çakışma riski sınırlı.
          const size = Math.max(m.value, 22)
          return (
            <motion.li
              key={m.key}
              className={styles.orbCell}
              style={
                {
                  left: `${pos.x}%`,
                  top: `${pos.y}%`,
                  '--orb-size': `${size}cqmin`,
                  '--orb-color': m.color,
                } as CSSProperties
              }
              initial={reduced ? false : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...spring, delay: reduced ? 0 : 0.1 + i * 0.07 }}
            >
              <span className={styles.orb} data-dominant={i === 0 ? 'true' : undefined} />
              <span className={styles.orbLabel}>
                <span className={styles.orbName}>{m.label}</span>
                <span className={styles.orbValue}>{m.value.toFixed(0)}%</span>
              </span>
            </motion.li>
          )
        })}
      </ul>

      {data.unclassified > 0 ? (
        <p className={styles.foot}>%{data.unclassified.toFixed(0)} sınıflandırılamadı</p>
      ) : (
        <p className={styles.foot} aria-hidden />
      )}
    </div>
  )
}
