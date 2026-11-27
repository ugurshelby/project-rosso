'use client'

/*
 * From Uiverse.io by arghyaBiswasDev - https://uiverse.io/arghyaBiswasDev/shaggy-ape-11
 * MIT License, Copyright (c) arghyaBiswasDev (Arghya Biswas)
 * Adapted for Rosso dark-premium design tokens and accessible touch targets.
 */

import { cn } from '@/lib/cn'
import styles from './toggle-switch.module.css'

export interface ToggleSwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  name?: string
  id?: string
  disabled?: boolean
  ariaLabel?: string
  className?: string
}

export function ToggleSwitch({
  checked,
  onChange,
  name,
  id,
  disabled = false,
  ariaLabel,
  className,
}: ToggleSwitchProps) {
  return (
    <label className={cn(styles.hitArea, disabled && styles.disabled, className)}>
      <span className={styles.switch}>
        <input
          id={id}
          name={name}
          type="checkbox"
          className={styles.input}
          checked={checked}
          disabled={disabled}
          aria-label={ariaLabel}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className={styles.slider} aria-hidden="true" />
      </span>
    </label>
  )
}
