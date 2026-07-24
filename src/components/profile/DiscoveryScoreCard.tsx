'use client'

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import styles from './DiscoveryScoreCard.module.css'

interface DiscoveryScoreCardProps {
  score: number
  genreCount: number
  /** Bu ay dinlenen benzersiz track sayısı — somut anlatı için (2026-07-17,
   *  Efendim: "6 kapak görüyorum ama bana ne anlattığını anlamıyorum"). */
  vaultTracks: number
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Kaşif'
  if (score >= 60) return 'Meraklı'
  if (score >= 40) return 'Seçici'
  if (score >= 20) return 'Sadık'
  return 'Odaklı'
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#10B981'
  if (score >= 60) return '#3B82F6'
  if (score >= 40) return '#F59E0B'
  return '#9333EA'
}

const SCORE_STORY: Record<string, string> = {
  Kaşif: 'Sürekli yeni bir şey arıyorsun — kütüphanen hızla genişliyor.',
  Meraklı: 'Tanıdık olanla yeniyi dengeliyorsun — ne saplantılı ne dağınık.',
  Seçici: 'Neyi dinleyeceğine özenle karar veriyorsun — az ama seçkin.',
  Sadık: 'Sevdiğine bağlısın — bulduğun birkaç şeyi derinlemesine tüketiyorsun.',
  Odaklı: 'Çekirdek bir zevkin var — dışarıya az sapıyorsun.',
}

export function DiscoveryScoreCard({ score, genreCount, vaultTracks }: DiscoveryScoreCardProps) {
  const reduced = usePrefersReducedMotion()
  const label = getScoreLabel(score)
  const color = getScoreColor(score)
  const circumference = 2 * Math.PI * 22
  const dash = (score / 100) * circumference
  const story = SCORE_STORY[label] ?? null

  return (
    <div className={styles.card}>
      <span className={styles.cardLabel}>Keşif Skoru</span>

      <div className={styles.body}>
        {/* Ring */}
        <div className={styles.ringWrap} aria-hidden>
          <svg viewBox="0 0 52 52" className={styles.ringSvg} aria-hidden>
            {/* Track */}
            <circle
              cx="26" cy="26" r="22"
              fill="none"
              stroke="rgba(255,255,255,0.07)"
              strokeWidth="3.5"
            />
            {/* Progress */}
            <circle
              cx="26" cy="26" r="22"
              fill="none"
              stroke={color}
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
              strokeDashoffset={circumference * 0.25}
              style={{
                filter: `drop-shadow(0 0 4px ${color}88)`,
                transition: reduced ? 'none' : 'stroke-dasharray 1s cubic-bezier(0.16,1,0.3,1)',
              }}
            />
          </svg>
          <span className={styles.ringScore} style={{ color }}>
            {score}
          </span>
        </div>

        <div className={styles.info}>
          <p className={styles.scoreLabel} style={{ color }}>{label}</p>
          <p className={styles.genreCount}>
            <span className={styles.genreNum}>{genreCount}</span>
            <span className={styles.genreSub}>tür</span>
          </p>
        </div>
      </div>

      {/* Somut anlatı — sayısal halka tek başına ne anlama geldiğini
          söylemiyordu (2026-07-17, Efendim'in gözlemi). */}
      {story && <p className={styles.story}>{story}</p>}
      <p className={styles.factRow}>
        Bu ay <strong>{vaultTracks}</strong> farklı şarkı, <strong>{genreCount}</strong> farklı tür.
      </p>
    </div>
  )
}
