'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { safeNextPath } from '@/lib/auth/validation'
import { ErrorCard } from '@/components/design/error-card'
import { PasswordField } from '@/components/auth/password-field'
import styles from '../auth.module.css'

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  // E-posta onayından gelindi mi? (register → callback → /login?confirmed=1)
  const justConfirmed = searchParams.get('confirmed') === '1'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    // Sunucu-taraflı brute-force koruması: denemeyi kaydet, limit aşıldıysa bloke.
    const normalizedEmail = email.trim().toLowerCase()

    const guard = await fetch('/api/auth/login-guard', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, action: 'check' }),
    }).catch(() => null)

    if (guard?.status === 429) {
      setError('Çok fazla başarısız deneme. Birkaç dakika sonra tekrar dene.')
      setLoading(false)
      return
    }

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    })

    if (signInError) {
      setError('E-posta veya şifre hatalı — tekrar dene.')
      setLoading(false)
      return
    }

    // Başarılı giriş — başarısız-deneme sayacını temizle.
    void fetch('/api/auth/login-guard', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, action: 'success' }),
    }).catch(() => null)

    router.replace(next)
    router.refresh()
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Giriş formu">
      <div className={styles.brand}>
        <span className={styles.title}>Tekrar hoş geldin</span>
        <span className={styles.subtitle}>Kaldığın yerden devam et</span>
      </div>

      {justConfirmed && (
        <p className={styles.success} role="status">
          E-postan doğrulandı. Şimdi giriş yapabilirsin.
        </p>
      )}

      <div className={styles.field}>
        <label className={styles.label} htmlFor="email">
          E-posta
        </label>
        <input
          id="email"
          name="email"
          className={styles.input}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="sen@ornek.com"
        />
      </div>

      <PasswordField
        id="password"
        label="Şifre"
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        placeholder="••••••••"
      />

      {error && (
        <div role="alert">
          <ErrorCard
            message="Giriş başarısız"
            description={error}
            onDismiss={() => setError(null)}
          />
        </div>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Giriş yapılıyor…' : 'Giriş yap'}
      </button>

      <div className={styles.meta}>
        <Link className={styles.link} href="/forgot-password">
          Şifremi unuttum
        </Link>
        <Link className={styles.linkAccent} href="/register">
          Hesap oluştur
        </Link>
      </div>
    </form>
  )
}
