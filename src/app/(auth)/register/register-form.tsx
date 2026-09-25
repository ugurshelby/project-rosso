'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { validateRegister } from '@/lib/auth/validation'
import { AuthField, AuthPasswordField } from '@/components/auth/auth-field'
import styles from '../auth.module.css'

export function RegisterForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const valid = validateRegister({ email, password, displayName })
    if (!valid.ok) {
      setError(valid.error)
      return
    }

    setLoading(true)
    const supabase = createClient()
    const { error: signUpError } = await supabase.auth.signUp({
      email: valid.data.email,
      password: valid.data.password,
      options: {
        data: { display_name: valid.data.displayName },
        // Onay linki callback'e döner; callback session'ı kurup `next`'e yönlendirir.
        // Kayıt akışında hedef GİRİŞ ekranı (Efendim: "onaydan sonra giriş yap
        // ekranına gitsin"). `confirmed=1` giriş sayfasında "hesabın doğrulandı,
        // giriş yap" mesajı için. Diğer akışlar (OAuth) kendi next'ini kullanır,
        // callback default'u /dashboard bozulmaz.
        emailRedirectTo: `${window.location.origin}/api/auth/callback?next=/login%3Fconfirmed%3D1`,
      },
    })

    if (signUpError) {
      setError('Sign-up didn’t finish — check the details and try again.')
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
          <span className={styles.title}>Check your email</span>
        </div>
        <p className={styles.success}>
          We sent a confirmation link to <strong>{email}</strong>.
          Open it to activate your account, then sign in.
        </p>
        <Link className={styles.linkAccent} href="/login">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.brand}>
        <span className={styles.title}>Sign up</span>
        <span className={styles.subtitle}>Start building your music archive</span>
      </div>

      <AuthField
        id="displayName"
        label="Display name"
        icon="name"
        autoComplete="name"
        value={displayName}
        onChange={setDisplayName}
        disabled={loading}
        placeholder="Your name"
      />

      <AuthField
        id="email"
        label="Email"
        icon="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
        disabled={loading}
        placeholder="you@example.com"
      />

      <AuthPasswordField
        id="password"
        label="Password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        disabled={loading}
        placeholder="At least 8 characters"
      />

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <p className={styles.legalNote}>
        By signing up you confirm you have read the{' '}
        <Link className={styles.linkAccent} href="/privacy">
          Privacy and data policy
        </Link>{' '}
        (KVKK). Your data is processed only to give you your own recaps and taste profile.
      </p>

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Creating account…' : 'Sign up'}
      </button>

      <p className={styles.switchLine}>
        Already have an account?{' '}
        <Link className={styles.linkAccent} href="/login">
          Sign in
        </Link>
      </p>
    </form>
  )
}
