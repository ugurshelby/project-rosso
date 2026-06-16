'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { emailSchema } from '@/lib/auth/validation'
import styles from '../auth.module.css'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const parsed = emailSchema.safeParse(email)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Geçerli bir e-posta gir.')
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      parsed.data,
      { redirectTo: `${window.location.origin}/api/auth/callback?next=/update-password` }
    )

    // Güvenlik: e-posta kayıtlı olsun olmasın aynı onay gösterilir (enumeration önleme)
    if (resetError) {
      setError('İstek gönderilemedi — biraz sonra tekrar dene.')
      setLoading(false)
      return
    }

    setSent(true)
    setLoading(false)
  }

  if (sent) {
    return (
      <div className={styles.form}>
        <div className={styles.brand}>
          <span className={styles.title}>E-postanı kontrol et</span>
        </div>
        <p className={styles.success}>
          Eğer <strong>{email}</strong> bir hesaba bağlıysa, şifre sıfırlama
          bağlantısını gönderdik. Bağlantıya tıklayıp yeni şifreni belirle.
        </p>
        <Link className={styles.linkAccent} href="/login">
          Giriş sayfasına dön
        </Link>
      </div>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.brand}>
        <span className={styles.title}>Şifreni mi unuttun?</span>
        <span className={styles.subtitle}>Sıfırlama bağlantısı gönderelim</span>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="email">
          E-posta
        </label>
        <input
          id="email"
          className={styles.input}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="sen@ornek.com"
        />
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Gönderiliyor…' : 'Sıfırlama bağlantısı gönder'}
      </button>

      <div className={styles.meta}>
        <Link className={styles.link} href="/login">
          Giriş yap
        </Link>
        <Link className={styles.linkAccent} href="/register">
          Hesap oluştur
        </Link>
      </div>
    </form>
  )
}
