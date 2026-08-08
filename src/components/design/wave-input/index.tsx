'use client'

import { useId } from 'react'
import styles from './wave-input.module.css'

export interface WaveInputProps {
  value: string
  onChange: (value: string) => void
  label: string
  name?: string
  required?: boolean
  type?: string
}

/** Dalga-etiketli input (login formu). B2.7 (2026-07-19): styled-components →
 *  CSS module; DOM yapısı ve stiller birebir korundu, yalnız stil runtime'ı değişti. */
export function WaveInput({
  value,
  onChange,
  label,
  name,
  required,
  type = 'text',
}: WaveInputProps) {
  const inputId = useId()
  const chars = label.split('').map((char, i) => (
    <span key={i} className={styles.labelChar} style={{ '--index': i } as React.CSSProperties}>
      {char}
    </span>
  ))

  return (
    <div className={styles.wrapper}>
      <div className={styles.waveGroup}>
        <input
          id={inputId}
          required={required}
          type={type}
          name={name}
          className={styles.input}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className={styles.bar} />
        <label className={styles.label} htmlFor={inputId}>{chars}</label>
      </div>
    </div>
  )
}
