'use client'

import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import type { GenreSlice, Streak } from '@/lib/profile/queries'
import styles from './StreakGenreCard.module.css'

interface StreakGenreCardProps {
  streak: Streak
  genreSpectrum: GenreSlice[]
}

const GENRE_COLORS = [
  '#F59E0B',
  '#10B981',
  '#3B82F6',
  '#9333EA',
  '#F472B6',
  '#34D399',
]

export function StreakGenreCard({ streak, genreSpectrum }: StreakGenreCardProps) {
  const reduced = usePrefersReducedMotion()
  const top = genreSpectrum.slice(0, 3)
  const topGenre = genreSpectrum[0]

  return (
    <div className={styles.grid}>
      {/* ── Streak — flame glassmorphism ── */}
      <div className={`${styles.card} ${styles.streakCard}`}>
        {/* Flame glow background */}
        <div className={styles.flameGlow} aria-hidden />

        {/* Animated flame icon */}
        <div className={`${styles.flameWrap} ${reduced ? styles.flameStatic : ''}`} aria-hidden>
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className={styles.flameSvg}
            aria-hidden
          >
            {/* Dış alev */}
            <path
              d="M12 2C12 2 7 8 7 13a5 5 0 0 0 10 0c0-3-2-5-2-5s1 3-1 5c-1.5 0-3-1.5-3-3 0-2 1-4 1-4z"
              fill="url(#flameOuter)"
              className={styles.flamePathOuter}
            />
            {/* İç alev — daha parlak */}
            <path
              d="M12 8c0 0-2 3-2 5.5a2 2 0 0 0 4 0C14 11 12 8 12 8z"
              fill="url(#flameInner)"
              className={styles.flamePathInner}
            />
            <defs>
              <linearGradient id="flameOuter" x1="12" y1="2" x2="12" y2="18" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="50%" stopColor="#F97316" />
                <stop offset="100%" stopColor="#DC2626" />
              </linearGradient>
              <linearGradient id="flameInner" x1="12" y1="8" x2="12" y2="15" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="100%" stopColor="#FBBF24" />
              </linearGradient>
            </defs>
          </svg>
        </div>

        {streak.currentDays > 0 ? (
          <>
            <span className={styles.streakValue}>{streak.currentDays}</span>
            <span className={styles.streakLabel}>Şu An Devam Ediyor</span>
            <span className={styles.streakSubValue}>Rekor: {streak.longestDays} gün</span>
          </>
        ) : (
          <>
            <span className={styles.streakValue}>{streak.longestDays}</span>
            <span className={styles.streakLabel}>En Uzun Seri</span>
          </>
        )}
      </div>

      {/* ── Genre — yalnız baskın tür değil, top-3 dağılımı anlatıcı liste ── */}
      <div className={`${styles.card} ${styles.genreCard}`}>
        <div className={styles.genreHeader}>
          <span className={styles.genreLabel}>Tür Dengesi</span>
        </div>
        {topGenre ? (
          <>
            <div className={styles.pieRow}>
              {top.map((g, i) => (
                <div
                  key={g.genre}
                  className={styles.pieSeg}
                  style={{
                    width: `${g.pct}%`,
                    background: GENRE_COLORS[i % GENRE_COLORS.length],
                  }}
                  title={`${g.genre} %${g.pct}`}
                />
              ))}
            </div>
            <ul className={styles.genreList}>
              {top.map((g, i) => (
                <li key={g.genre} className={styles.genreListRow}>
                  <span
                    className={styles.genreDot}
                    style={{ background: GENRE_COLORS[i % GENRE_COLORS.length] }}
                    aria-hidden
                  />
                  <span className={styles.genreListName}>{g.genre}</span>
                  <span className={styles.genreListPct}>%{g.pct}</span>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className={styles.empty}>Henüz veri yok</p>
        )}
      </div>
    </div>
  )
}
