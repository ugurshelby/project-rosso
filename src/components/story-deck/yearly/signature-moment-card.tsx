'use client'

import { useReducedMotion } from 'motion/react'
import type { SignatureMoment } from '@/lib/recap/yearly-narratives'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface SignatureMomentCardProps {
  periodLabel: string
  moment: SignatureMoment | null
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 12 — Signature Moment (spec §B.12). Kullanıcı yalnızca
 * BİR rekor görür (öncelik sıralı ilk-eşik-geçen aday, bkz. pickSignatureMoment).
 *
 * 2026-07-18 (Efendim: "mevcut çiçekli/taşlı arka plan temayı desteklemiyor,
 * bilgisayar ekranı temalı mavi-kırmızı görsel kullanılmalı") — böyle bir
 * görsel mevcut 11 sanat eserinde yok (Efendim onayladı: geçici CSS gradient,
 * gerçek görsel geldiğinde değiştirilecek). Streak ikonu StreakGenreCard'dan
 * taşındı (profile/StreakGenreCard.tsx) — gradient ID + keyframe isimleri
 * unique'leştirildi, çakışma riski sıfırlandı.
 */
export function SignatureMomentCard({ periodLabel, moment, index, total }: SignatureMomentCardProps) {
  const reduced = useReducedMotion()

  return (
    <div className={styles.cardShell}>
      <div className={yearlyStyles.signatureBg} aria-hidden="true" />
      <div className={styles.cardContent}>
        <div className={yearlyStyles.signatureGridCentered}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · İMZA ANIN</span>

          <div className={yearlyStyles.signatureFlameGlow} aria-hidden />
          <div className={`${yearlyStyles.signatureFlameWrap} ${reduced ? yearlyStyles.signatureFlameStatic : ''}`} aria-hidden>
            <svg viewBox="0 0 24 24" fill="none" className={yearlyStyles.signatureFlameSvg} aria-hidden>
              <path
                d="M12 2C12 2 7 8 7 13a5 5 0 0 0 10 0c0-3-2-5-2-5s1 3-1 5c-1.5 0-3-1.5-3-3 0-2 1-4 1-4z"
                fill="url(#flameOuter-signature)"
                className={yearlyStyles.signatureFlamePathOuter}
              />
              <path
                d="M12 8c0 0-2 3-2 5.5a2 2 0 0 0 4 0C14 11 12 8 12 8z"
                fill="url(#flameInner-signature)"
                className={yearlyStyles.signatureFlamePathInner}
              />
              <defs>
                <linearGradient id="flameOuter-signature" x1="12" y1="2" x2="12" y2="18" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FBBF24" />
                  <stop offset="50%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#DC2626" />
                </linearGradient>
                <linearGradient id="flameInner-signature" x1="12" y1="8" x2="12" y2="15" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#FEF08A" />
                  <stop offset="100%" stopColor="#FBBF24" />
                </linearGradient>
              </defs>
            </svg>
          </div>

          {moment ? (
            <>
              <p className={yearlyStyles.signatureHeadline}>{moment.headline}</p>
              <p className={yearlyStyles.signatureDetail}>{moment.detail}</p>
            </>
          ) : (
            <p className={yearlyStyles.peakSub}>Bu yıl için öne çıkan bir an bulunamadı.</p>
          )}

          <div className={styles.cardFooter} style={{ width: '100%' }}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={styles.srcBadge}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
