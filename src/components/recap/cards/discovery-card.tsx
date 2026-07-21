'use client'

import { motion, useReducedMotion } from 'motion/react'
import { Music } from 'lucide-react'
import styles from './discovery-card.module.css'

/**
 * Kart 5 — "The Discovery Archive" (FAZ R1.5, 2026-07-21).
 *
 * Efendim'in tarifi ★ KABUL KRİTERİ:
 *   · Müzik dergisinin "Yeni Yetenekler" indeksi — asimetrik, tipografi odaklı
 *   · Mobil: üst yarı devasa ay adı + keşif sayısı, alt yarı iki bindirmeli kare
 *   · Masaüstü: 1fr 1fr, solda manifesto, sağda hücreler, ortada dikey ayraç
 *   · 1:1 kilidi — Kart 3/4'teki kırpılma hatası TEKRARLANMAZ
 *   · Uzun ay adları (SEPTEMBER) clamp+cqi ile sınırlanır, ellipsis YASAK
 *
 * Ortak dersler (plan §6): dikey merkez varsayılan · sarma zorunlu ·
 * şarkı adları basılmadan temizlenir · metin görsel üstündeyse scrim.
 */
export interface DiscoveryData {
  /** 'YYYY-MM-DD' — ayın ilk günü. */
  month_start: string
  new_artists: number
  new_tracks: number
  /** O ayın öne çıkan keşifleri (varsa) — 1:1 kare olarak basılır. */
  top_artist?: { name: string; image_url: string | null } | null
  top_track?: { title: string; artist: string | null; image_url: string | null } | null
}

const nf = new Intl.NumberFormat('tr-TR')

/** 'YYYY-MM-DD' → 'ARALIK'. Tarih ayrıştırması UTC'de yapılır: yerel saat
 *  diliminde `new Date('2025-12-01')` bir önceki aya kayabilir. */
function monthLabel(iso: string): string {
  const [y, m] = iso.split('-').map(Number)
  if (!y || !m) return ''
  return new Intl.DateTimeFormat('tr-TR', { month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .toLocaleUpperCase('tr-TR')
}

export function DiscoveryCard({ data }: { data: DiscoveryData }) {
  const reduced = useReducedMotion()
  const ay = monthLabel(data.month_start)

  const spring = reduced
    ? { duration: 0 }
    : ({ type: 'spring', stiffness: 380, damping: 34 } as const)

  return (
    <div className={styles.frame}>
      <div className={styles.glow} />

      <div className={styles.content}>
        {/* Sol: tipografik manifesto */}
        <motion.div
          className={styles.manifesto}
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <span className={styles.eyebrow}>EN ÇOK KEŞFETTİĞİN AY</span>
          <p className={styles.month}>{ay}</p>
          <p className={styles.count}>
            {nf.format(data.new_artists)}
            <span className={styles.countUnit}>YENİ SANATÇI</span>
          </p>
          <p className={styles.sub}>
            {nf.format(data.new_tracks)}
            <span className={styles.subUnit}>YENİ ŞARKI</span>
          </p>
        </motion.div>

        {/* Sağ: iki keşif hücresi — mobilde bindirmeli, masaüstünde ardışık */}
        <div className={styles.cells}>
          {data.top_track && (
            <motion.figure
              className={`${styles.cell} ${styles.cellA}`}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { ...spring, delay: 0.06 }}
            >
              <span className={styles.square}>
                {data.top_track.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={data.top_track.image_url} alt="" className={styles.img} />
                ) : (
                  <span className={styles.imgFallback}>
                    <Music size={18} aria-hidden />
                  </span>
                )}
              </span>
              <figcaption className={styles.caption}>
                <span className={styles.capLabel}>ŞARKI</span>
                <span className={styles.capTitle}>{data.top_track.title}</span>
                {data.top_track.artist && (
                  <span className={styles.capMeta}>{data.top_track.artist}</span>
                )}
              </figcaption>
            </motion.figure>
          )}

          {data.top_artist && (
            <motion.figure
              className={`${styles.cell} ${styles.cellB}`}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? { duration: 0 } : { ...spring, delay: 0.12 }}
            >
              <span className={styles.square}>
                {data.top_artist.image_url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={data.top_artist.image_url} alt="" className={styles.img} />
                ) : (
                  <span className={styles.imgFallback}>
                    <Music size={18} aria-hidden />
                  </span>
                )}
              </span>
              <figcaption className={styles.caption}>
                <span className={styles.capLabel}>SANATÇI</span>
                <span className={styles.capTitle}>{data.top_artist.name}</span>
              </figcaption>
            </motion.figure>
          )}
        </div>
      </div>
    </div>
  )
}
