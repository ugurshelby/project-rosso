'use client'

import { motion, useReducedMotion } from 'motion/react'
import styles from './manifesto-card.module.css'

/**
 * Kart 2 — "The Manifesto Poster / Festival Line-up" (FAZ R1, 2026-07-20).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · Dashboard'daki gibi kutucuklara bölünmez — tek tipografik manifesto
 *   · 4 dev satır, aralarında çizgi/border/radius YOK, yalnız whitespace
 *   · Sayı %100 opak, birim etiketi %50 → hiyerarşi
 *   · Metinler algoritmik yorum İÇERMEZ, yalnız verinin ham adı
 *   · Motion: şelale gibi stagger, 200ms'i aşmaz, spring(380/34)
 *
 * FAZ R1.2 — "Balanced Brutalism" (Efendim'in mobil düzeltmesi):
 *   Satırlar mobilde/tablette ZİKZAK yaslanır (tek→sol, çift→sağ) ve dikey
 *   viewport'a space-between ile dağılır. Böylece "sol-orta kısımda sıkışmış
 *   küçük blok + üstte altta kara delik" sorunu kapanır. Masaüstünde zikzak
 *   CSS'te sıfırlanır (2 sütun, ikisi de sola yaslı blok).
 */
export interface ManifestoData {
  minutes: number
  tracks: number
  artists: number
  dominant_genre: string | null
  /**
   * A6 — araba dinlemesi. Plan (P3): *"ayrı ekran YOK, tek satır"*.
   * Dört dev satırın arasına beşinci bir sayı olarak GİRMEZ — poster ritmi
   * bozulur. Kartın altında ince bir dipnot olarak durur.
   * Veri yoksa alan hiç gelmez (worker yazmaz) → satır basılmaz.
   */
  car_hours?: number
  car_sessions?: number
  /**
   * A13.7 — tür çeşitliliği. Plan: *"manifesto SATIRI"* — ayrı kart değil.
   * Dört dev satıra beşinci eklemez; A6 ile aynı dipnot bölgesinde durur.
   */
  genre_count?: number
  /**
   * A13.2 — dönem keşif toplamı. Aylık Discovery kartı (Kart 5) korunur;
   * bu, dönemin tamamına bakan ayrı bir sayı.
   */
  new_artists?: number
}

const nf = new Intl.NumberFormat('tr-TR')

export function ManifestoCard({ data }: { data: ManifestoData }) {
  const reduced = useReducedMotion()

  // Satırlar: [sayı/söz, birim]. Baskın tür yoksa o satır hiç basılmaz —
  // "boş kutu içinde yalnız sayı" yasağının kardeşi: boş satır da basmayız.
  const lines: Array<[string, string]> = [
    [nf.format(data.minutes), 'DAKİKA'],
    [nf.format(data.tracks), 'ŞARKI'],
    [nf.format(data.artists), 'SANATÇI'],
  ]
  if (data.dominant_genre) {
    lines.push([data.dominant_genre.toLocaleUpperCase('tr-TR'), 'BASKIN TÜR'])
  }

  return (
    <div className={styles.frame}>
      <div className={styles.glow} />
      <div className={styles.content}>
        {lines.map(([value, unit], i) => (
          <motion.p
            key={unit}
            /* Zikzak: tek satır sola, çift satır sağa yaslanır (mobil/tablet).
               Masaüstünde CSS bu iki sınıfı da sola sabitler. */
            className={`${styles.line} ${i % 2 === 0 ? styles.lineLeft : styles.lineRight}`}
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              reduced
                ? { duration: 0 }
                : {
                    type: 'spring',
                    stiffness: 380,
                    damping: 34,
                    // Şelale: 4 satır toplam 200ms'i aşmaz (3×0.06 = 0.18s)
                    delay: i * 0.06,
                  }
            }
          >
            {value}
            <span className={styles.unit}>{unit}</span>
          </motion.p>
        ))}

        {/* Dipnotlar — sayı bağırmaz, hatırlatır.
            A6 (araba) · A13.7 (tür çeşitliliği) · A13.2 (keşif toplamı).
            Üçü de "ayrı kart DEĞİL" kuralına tabi; dört dev satırın ritmini
            bozmadan altta dururlar. Verisi olmayan satır hiç basılmaz. */}
        {data.car_sessions ? (
          <motion.p
            className={styles.footnote}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduced ? { duration: 0 } : { delay: lines.length * 0.06 }}
          >
            Bunun {nf.format(Math.round(data.car_hours ?? 0))} saatini arabada dinledin.
          </motion.p>
        ) : null}

        {data.genre_count ? (
          <motion.p
            className={styles.footnote}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduced ? { duration: 0 } : { delay: lines.length * 0.06 + 0.05 }}
          >
            {nf.format(data.genre_count)} farklı tür arasında dolaştın.
          </motion.p>
        ) : null}

        {data.new_artists ? (
          <motion.p
            className={styles.footnote}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reduced ? { duration: 0 } : { delay: lines.length * 0.06 + 0.1 }}
          >
            {nf.format(data.new_artists)} sanatçıyla ilk kez tanıştın.
          </motion.p>
        ) : null}
      </div>
    </div>
  )
}
