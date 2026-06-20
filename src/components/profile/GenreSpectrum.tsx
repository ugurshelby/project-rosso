'use client'

import { useReducedMotion } from 'motion/react'
import type { GenreSlice } from '@/lib/profile/queries'
import styles from './GenreSpectrum.module.css'

interface GenreSpectrumProps {
  slices: GenreSlice[]
}

export function GenreSpectrum({ slices }: GenreSpectrumProps) {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section>
      <h3 className="font-display text-lg font-bold text-(--color-text-primary) mb-3">
        Tür Spektrumu
      </h3>

      {slices.length === 0 ? (
        <p className="text-sm text-(--color-text-secondary)">
          Tür verisi henüz yok. Kütüphaneni eşleştirince burada tür dağılımını
          göreceksin.
        </p>
      ) : (
        <div className="card p-5 space-y-3">
          {slices.map((slice) => (
            <div key={slice.genre} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-sm text-(--color-text-secondary) truncate">
                {slice.genre}
              </span>
              <div className={styles.track}>
                <div
                  className={`${styles.bar} ${prefersReducedMotion ? '' : styles.shimmer}`}
                  style={{ width: `${slice.pct}%` }}
                />
              </div>
              <span className="font-(--font-jetbrains-mono) text-xs text-(--color-text-tertiary) w-10 text-right">
                %{slice.pct}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
