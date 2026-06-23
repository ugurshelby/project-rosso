import { Flame } from 'lucide-react'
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
  const top = genreSpectrum.slice(0, 3)
  const topGenre = genreSpectrum[0]

  return (
    <div className={styles.grid}>
      {/* Streak */}
      <div className={styles.card}>
        <Flame size={20} className={styles.flameIcon} aria-hidden />
        <span className={styles.streakValue}>{streak.longestDays}</span>
        <span className={styles.streakLabel}>Günlük Seri</span>
      </div>

      {/* Genre */}
      <div className={styles.card}>
        <div className={styles.genreHeader}>
          <span className={styles.genreLabel}>Tür</span>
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
            <p className={styles.topGenreName}>{topGenre.genre}</p>
            <p className={styles.topGenrePct}>%{topGenre.pct}</p>
          </>
        ) : (
          <p className={styles.empty}>Henüz veri yok</p>
        )}
      </div>
    </div>
  )
}
