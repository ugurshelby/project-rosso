'use client'

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { useCountUp } from '@/lib/hooks/use-count-up'
import styles from './discovery-score-card.module.css'

interface DiscoveryScoreCardProps {
  score: number
  genreCount: number
  /** Bu ay dinlenen benzersiz track sayısı — somut anlatı için (2026-07-17,
   *  Efendim: "6 kapak görüyorum ama bana ne anlattığını anlamıyorum"). */
  vaultTracks: number
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Explorer'
  if (score >= 60) return 'Curious'
  if (score >= 40) return 'Selective'
  if (score >= 20) return 'Loyal'
  return 'Focused'
}

/**
 * Keşif skoru TEK bir metriktir — kategori değil. Tek renkli grafikler
 * mor yoğunluk rampasını kullanır (dashboard-design.md §3.6); kategori
 * renkleri (§3.6 tablosu) yalnız tür ayrımı içindir.
 *
 * Skor yükseldikçe halka doygunlaşır: düşük skor sönük, yüksek skor parlak.
 * Eski sürüm yeşil/mavi/amber/mor karışımı veriyordu — dört ayrı renk ailesi,
 * tek renkli arayüz diliyle çelişiyordu (2026-08-01 müfettiş denetimi).
 */
function getScoreColor(score: number): string {
  if (score >= 80) return 'var(--v1)'
  if (score >= 60) return 'var(--v2)'
  if (score >= 40) return 'var(--v3)'
  return 'var(--v4)'
}

const SCORE_STORY: Record<string, string> = {
  Explorer: 'You’re always looking for something new — your library is growing fast.',
  Curious: 'You balance the familiar with the new — neither obsessed nor scattered.',
  Selective: 'You choose what you play with care — fewer songs, more intention.',
  Loyal: 'You stick with what you love — a handful of things, played deeply.',
  Focused: 'You have a core taste — you rarely wander far from it.',
}

export function DiscoveryScoreCard({ score, genreCount, vaultTracks }: DiscoveryScoreCardProps) {
  const reduced = usePrefersReducedMotion()
  const label = getScoreLabel(score)
  const color = getScoreColor(score)
  const circumference = 2 * Math.PI * 22
  const dash = (score / 100) * circumference
  const story = SCORE_STORY[label] ?? null
  const scoreCount = useCountUp(score)
  const genreCount_ = useCountUp(genreCount)
  const vaultTracksCount = useCountUp(vaultTracks)

  return (
    <div className={styles.card}>
      <span className={styles.cardLabel}>Discovery score</span>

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
                // ⚠ `${color}88` alfa eki CSS değişkeniyle çalışmaz
                // (var(--v1)88 geçersiz) — glow rampanın kendi alfasından gelir.
                filter: 'drop-shadow(0 0 4px var(--glow))',
                transition: reduced ? 'none' : 'stroke-dasharray 1s cubic-bezier(0.16,1,0.3,1)',
              }}
            />
          </svg>
          {/* İstatistik sayısı accent/renk almaz (§3.1) — veri olarak okunur. */}
          <span className={styles.ringScore}>{scoreCount}</span>
        </div>

        <div className={styles.info}>
          <p className={styles.scoreLabel} style={{ color }}>{label}</p>
          <p className={styles.genreCount}>
            <span className={styles.genreNum}>{genreCount_}</span>
            <span className={styles.genreSub}>genre</span>
          </p>
        </div>
      </div>

      {/* Somut anlatı — sayısal halka tek başına ne anlama geldiğini
          söylemiyordu (2026-07-17, Efendim'in gözlemi). */}
      {story && <p className={styles.story}>{story}</p>}
      <p className={styles.factRow}>
        Bu ay <strong>{vaultTracksCount}</strong> farklı şarkı, <strong>{genreCount_}</strong> farklı tür.
      </p>
    </div>
  )
}
