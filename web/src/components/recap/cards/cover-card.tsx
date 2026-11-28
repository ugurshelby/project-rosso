'use client'

import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { recapCoverArtSrc, type RecapCoverArtId } from '@/lib/recap/cover-art'
import { springFor, SPRING_REVEAL } from '@/lib/motion/apple-spring'
import styles from './cover-card.module.css'

/**
 * Kart 1 — "Kitap Kapağı / Prestijli Dergi Kapağı" (FAZ R0.1, 2026-07-20).
 *
 * - Görsel 1:1 kare, tek piksel kesilmez (`object-fit: contain`), arkada blur ayna.
 * - Aylık başlıklarda ("October 2026", "September 2026", "Ağustos 2026") ay ve yıl
 *   iki temiz satıra ayrılır ve karakter sayısına göre ölçeklenir; böylece hiçbir ay
 *   veya yıl adı asla ortadan bölünmez ve üst/alt barlara taşmaz.
 */
export function CoverCard({
  title,
  coverArtId,
  issueLabel,
}: {
  /** Yıllıkta "2025", aylıkta "Aralık 2026" / "October 2026". */
  title: string
  coverArtId: RecapCoverArtId
  /** "ANNUAL ARCHIVE" | "MONTHLY ISSUE" — donmuş payload'dan gelir. */
  issueLabel: string
}) {
  const reduced = useReducedMotion()
  const src = recapCoverArtSrc(coverArtId)

  const trimmed = title.trim()
  const monthlyMatch = /^(.+?)\s+(\d{4})$/.exec(trimmed)
  const monthPart = monthlyMatch?.[1] ?? null
  const yearPart = monthlyMatch?.[2] ?? null
  const isMonthly = monthPart !== null && yearPart !== null

  const titleStyle = isMonthly
    ? ({ '--month-chars': Math.max(5, monthPart.length) } as CSSProperties)
    : undefined

  return (
    <div className={styles.frame}>
      <div className={styles.mirror}>
        {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
        <img src={src} alt="" loading="lazy" fetchPriority="low" decoding="async" />
      </div>
      <div className={styles.scrim} />

      <div className={styles.content}>
        <motion.div
          className={styles.art}
          initial={reduced ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={springFor(!!reduced, SPRING_REVEAL)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- journey-view.tsx ile aynı desen */}
          <img src={src} alt="" loading="eager" fetchPriority="high" decoding="async" />
        </motion.div>

        <div className={styles.text}>
          <motion.h1
            className={`${styles.title} ${isMonthly ? styles.titleMonthly : styles.titleAnnual}`}
            style={titleStyle}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={
              reduced
                ? { duration: 0 }
                : { duration: 0.22, delay: 0.18, ease: [0.9, 0, 0.1, 1] }
            }
          >
            {isMonthly ? (
              <>
                <span className={styles.monthLine}>{monthPart}</span>{' '}
                <span className={styles.yearLine}>{yearPart}</span>
              </>
            ) : (
              trimmed
            )}
          </motion.h1>

          <motion.p
            className={styles.issueLabel}
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={
              reduced ? { duration: 0 } : { duration: 0.3, delay: 0.34, ease: 'easeOut' }
            }
          >
            {issueLabel}
          </motion.p>
        </div>
      </div>
    </div>
  )
}
