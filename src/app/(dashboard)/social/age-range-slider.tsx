'use client'

import { useId } from 'react'
import styles from './age-range-slider.module.css'

const FLOOR = 18
const CEIL = 65

interface AgeRangeSliderProps {
  min: number
  max: number
  onChange: (min: number, max: number) => void
}

/**
 * Dating-app tarzı çift-uçlu yaş aralığı slider'ı (2026-07-18, Efendim:
 * "minimum ve maksimum yaş klavye açarak girmek yerine kaydırarak
 * belirlenmeli"). İki üst üste binen native <input type="range"> — iOS/Android
 * dokunmatik sürüklemeyi ücretsiz sağlar, ekstra kütüphane gerekmez.
 */
export function AgeRangeSlider({ min, max, onChange }: AgeRangeSliderProps) {
  const minId = useId()
  const maxId = useId()

  function handleMinChange(value: number) {
    onChange(Math.min(value, max - 1), max)
  }
  function handleMaxChange(value: number) {
    onChange(min, Math.max(value, min + 1))
  }

  const minPct = ((min - FLOOR) / (CEIL - FLOOR)) * 100
  const maxPct = ((max - FLOOR) / (CEIL - FLOOR)) * 100

  return (
    <div className={styles.wrap}>
      <div className={styles.valueRow} aria-live="polite">
        <span className={styles.value}>{min}</span>
        <span className={styles.valueDash} aria-hidden>—</span>
        <span className={styles.value}>{max}</span>
      </div>

      <div className={styles.track}>
        <div
          className={styles.trackFill}
          style={{ left: `${minPct}%`, right: `${100 - maxPct}%` }}
          aria-hidden
        />
        <input
          id={minId}
          type="range"
          className={styles.thumb}
          min={FLOOR}
          max={CEIL}
          value={min}
          onChange={(e) => handleMinChange(Number(e.target.value))}
          aria-label="Minimum yaş"
        />
        <input
          id={maxId}
          type="range"
          className={styles.thumb}
          min={FLOOR}
          max={CEIL}
          value={max}
          onChange={(e) => handleMaxChange(Number(e.target.value))}
          aria-label="Maksimum yaş"
        />
      </div>

      <div className={styles.scaleRow} aria-hidden>
        <span>{FLOOR}</span>
        <span>{CEIL}+</span>
      </div>
    </div>
  )
}
