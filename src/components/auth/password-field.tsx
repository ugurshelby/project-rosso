'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import styles from '@/app/(auth)/auth.module.css'

interface PasswordFieldProps {
  id: string
  name?: string
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete?: string
  placeholder?: string
  required?: boolean
}

/** FAZ 5 — şifre göster/gizle, ≥44px dokunma hedefi. */
export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  required = true,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className={styles.field}>
      <label className={styles.label} htmlFor={id}>
        {label}
      </label>
      <div className={styles.passwordWrap}>
        <input
          id={id}
          name={name ?? id}
          className={styles.input}
          type={visible ? 'text' : 'password'}
          autoComplete={autoComplete}
          required={required}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
        />
        <button
          type="button"
          className={styles.passwordToggle}
          aria-pressed={visible}
          aria-label={visible ? 'Şifreyi gizle' : 'Şifreyi göster'}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
        </button>
      </div>
    </div>
  )
}
