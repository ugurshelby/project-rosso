'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { emailSchema } from '@/lib/auth/validation'
import { AuthField } from '@/components/auth/auth-field'
import styles from '../auth.module.css'

export function ForgotPasswordForm({ linkInvalid = false }: { linkInvalid?: boolean }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(
    linkInvalid
      ? 'That reset link didn’t work — it may have expired, been opened already, or been opened in a different browser. Request a new one and open it in the same browser.'
      : null,
  )
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    const parsed = emailSchema.safeParse(email)
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid email.')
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
      setError('The request couldn’t be sent — try again in a bit.')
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
          If <strong>{email}</strong> is tied to an account, we sent a password
          reset link. Open it to choose a new password.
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
        <span className={styles.title}>Forgot your password?</span>
        <span className={styles.subtitle}>We’ll send a reset link</span>
      </div>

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

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Sending…' : 'Send reset link'}
      </button>

      <p className={styles.switchLine}>
        Remember your password?{' '}
        <Link className={styles.linkAccent} href="/login">
          Sign in
        </Link>
      </p>
    </form>
  )
}
