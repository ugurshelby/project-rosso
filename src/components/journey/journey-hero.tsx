'use client'

import Link from 'next/link'
import { X } from 'lucide-react'
import type { JourneyArc, JourneyYear } from '@/lib/journey/read'
import styles from './journey-hero.module.css'

interface JourneyHeroProps {
  arc: JourneyArc
  totalPlays: number
  hasSilenceGap: boolean
  silenceStartYear: number
  silenceEndYear: number
  firstDataYear: number | null
}

const nf = new Intl.NumberFormat('tr-TR')

function parseOriginDate(iso: string): { day: number; month: string; year: number } | null {
  if (!iso) return null
  try {
    const d = new Date(iso)
    return {
      day: d.getDate(),
      month: d.toLocaleDateString('tr-TR', { month: 'long' }),
      year: d.getFullYear(),
    }
  } catch {
    return null
  }
}

/**
 * Journey açılış sahnesi — tam viewport prolog.
 * Eski eyebrow + "Senin hikâyen" + paragraf yığını yerine tipografik tableau:
 * ilk dinleme anı → (varsa) sessizlik perdesi → aşağı kaydır ipucu.
 */
export function JourneyHero({
  arc,
  totalPlays,
  hasSilenceGap,
  silenceStartYear,
  silenceEndYear,
  firstDataYear,
}: JourneyHeroProps) {
  const origin = parseOriginDate(arc.firstTrack.playedAt)

  return (
    <section className={styles.hero} aria-label="Yolculuk açılışı">
      <div className={styles.heroScrim} aria-hidden />
      <div className={styles.heroGrain} aria-hidden />

      <Link href="/recap" className={styles.heroClose} aria-label="Recap arşivine dön">
        <X size={18} strokeWidth={2} aria-hidden />
      </Link>

      <div className={styles.heroStage}>
        <div className={styles.origin}>
          {origin ? (
            <p className={styles.originYear} aria-hidden>
              {origin.year}
            </p>
          ) : null}

          <div className={styles.originBody}>
            {origin ? (
              <span className={styles.originDate}>
                {origin.day} {origin.month} {origin.year}
              </span>
            ) : null}

            <p className={styles.originArtist}>{arc.firstTrack.artist}</p>
            <p className={styles.originTrack}>{arc.firstTrack.title}</p>

            <p className={styles.originStat}>
              <span className={styles.originStatNum}>{nf.format(totalPlays)}</span>
              <span className={styles.originStatLabel}>dinleme · bugüne</span>
            </p>
          </div>
        </div>

        {hasSilenceGap ? (
          <>
            <div className={styles.actBreak} aria-hidden>
              <span className={styles.actLine} />
              <span className={styles.actDot} />
              <span className={styles.actLine} />
            </div>

            <div className={styles.silence}>
              <p className={styles.silenceYears} aria-label={`${silenceStartYear} ile ${silenceEndYear} arası`}>
                <span>{silenceStartYear}</span>
                <span className={styles.silenceDash} aria-hidden />
                <span>{silenceEndYear}</span>
              </p>
              <p className={styles.silenceText}>
                Sessizlik. Müzik vardı ama iz bırakmadı — anlatacak kadar değil.
              </p>
              {firstDataYear ? (
                <p className={styles.silenceNext}>
                  <span className={styles.silenceNextLabel}>Arşiv başlıyor</span>
                  <span className={styles.silenceNextYear}>{firstDataYear}</span>
                </p>
              ) : null}
            </div>
          </>
        ) : null}
      </div>

      <p className={styles.scrollCue} aria-hidden>
        <span className={styles.scrollCueLine} />
        <span className={styles.scrollCueText}>Kaydır</span>
      </p>
    </section>
  )
}
