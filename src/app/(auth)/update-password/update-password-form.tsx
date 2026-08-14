'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { passwordSchema } from '@/lib/auth/validation'
import { AuthPasswordField } from '@/components/auth/auth-field'
import styles from '../auth.module.css'

export function UpdatePasswordForm() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const parsed = passwordSchema.safeParse(password)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Şifre geçersiz.')
      return
    }
    if (password !== confirm) {
      setError('Şifreler eşleşmiyor — tekrar kontrol et.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data,
    })

    if (updateError) {
      setError('Şifre güncellenemedi — bağlantı süresi dolmuş olabilir, yeniden iste.')
      setLoading(false)
      return
    }

    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.brand}>
        <span className={styles.title}>Yeni şifre belirle</span>
        <span className={styles.subtitle}>En az 8 karakter</span>
      </div>

      <AuthPasswordField
        id="password"
        label="Yeni şifre"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        disabled={loading}
        placeholder="••••••••"
      />

      <AuthPasswordField
        id="confirm"
        label="Yeni şifre (tekrar)"
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
        disabled={loading}
        placeholder="••••••••"
      />

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Güncelleniyor…' : 'Şifreyi güncelle'}
      </button>
    </form>
  )
}
