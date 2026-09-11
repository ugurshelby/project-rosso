'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient, makeAuthCookiesSessionOnly } from '@/lib/supabase/client'
import { safeNextPath } from '@/lib/auth/validation'
import { ErrorCard } from '@/components/design/error-card'
import { AuthField, AuthPasswordField, RememberRow } from '@/components/auth/auth-field'
import styles from '../auth.module.css'

/**
 * Yönlendirmeyle gelen hata kodlarının kullanıcı diline çevirisi.
 *
 * ⚠ Kodlar sabit bir sözlükten okunuyor — URL'deki ham `error`
 * değeri EKRANA BASILMIYOR. Aksi hâlde saldırgan
 * `/login?error=<script>` benzeri bir bağlantı paylaşarak yansıtılmış
 * içerik enjekte etmeye çalışabilirdi (React kaçışlasa da, bilinmeyen
 * girdiyi hiç göstermemek daha temiz bir sınır).
 */
const OAUTH_ERROR_MESSAGES: Record<string, string | undefined> = {
  private: 'This app is personal — only the owner can sign in.',
  provider_disabled: 'Provider sign-in is closed right now. You can continue with email.',
  unknown_provider: 'This sign-in method isn’t recognized.',
  oauth_start_failed: 'Couldn’t connect to the provider. Try again in a bit.',
  auth_failed: 'Sign-in didn’t finish. Try again.',
  missing_code: 'Sign-in didn’t finish — the link looks incomplete.',
}

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = safeNextPath(searchParams.get('next'))
  // E-posta onayından gelindi mi? (register → callback → /login?confirmed=1)
  const justConfirmed = searchParams.get('confirmed') === '1'
  /*
   * Yönlendirme ile gelen hata kodu (FAZ KİMLİK-V2, 2026-08-13).
   *
   * OAuth başlatma ucu ve `callback` başarısızlıkta `/login?error=…`
   * adresine döner. Bu kod okunmazsa kullanıcı sessizce login
   * ekranında bulur kendini ve NEDEN geri geldiğini bilemez —
   * "tıkladım, hiçbir şey olmadı" hissi. Sessiz hata, yeni bir UI
   * yüzeyinde en sık tekrarlayan boşluklardan biri.
   */
  const redirectError = OAUTH_ERROR_MESSAGES[searchParams.get('error') ?? '']

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  /*
   * "Beni hatırla" — varsayılan İŞARETLİ (FAZ KİMLİK-V2.1, 2026-08-14).
   *
   * ⚠ Varsayılanın `true` olması bilinçli: Supabase oturumu bugüne kadar
   * zaten kalıcıydı. `false` yapmak, kutuyu hiç fark etmeyen mevcut
   * kullanıcıları sekme kapanınca oturumdan atardı — sessiz bir davranış
   * değişikliği. Kutu var olan davranışı GÖRÜNÜR kılıyor, değiştirmiyor.
   */
  const [remember, setRemember] = useState(true)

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
      setError('Too many failed attempts. Try again in a few minutes.')
      setLoading(false)
      return
    }

    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    })

    if (signInError) {
      setError('Email or password is wrong — try again.')
      setLoading(false)
      return
    }

    // Başarılı giriş — başarısız-deneme sayacını temizle.
    void fetch('/api/auth/login-guard', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: normalizedEmail, action: 'success' }),
    }).catch(() => null)

    /*
     * "Beni hatırla" kapalıysa oturumu tarayıcı kapanınca bitir.
     * ⚠ Sırası önemli: çerezler ancak giriş BAŞARILI olduktan sonra
     * var; daha önce çağırmak hiçbir şey bulamazdı.
     */
    if (!remember) makeAuthCookiesSessionOnly()

    router.replace(next)
    router.refresh()
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate aria-label="Sign-in form">
      <div className={styles.brand}>
        <span className={styles.title}>Welcome back</span>
        <span className={styles.subtitle}>Pick up where you left off</span>
      </div>

      {justConfirmed && (
        <p className={styles.success} role="status">
          Your email is confirmed. You can sign in now.
        </p>
      )}

      {redirectError && !error && (
        <div role="alert">
          <ErrorCard message="Sign-in didn’t finish" description={redirectError} />
        </div>
      )}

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
        autoComplete="current-password"
        disabled={loading}
        placeholder="••••••••"
      />

      <RememberRow checked={remember} onChange={setRemember} forgotHref="/forgot-password" />

      {error && (
        <div role="alert">
          <ErrorCard
            message="Sign-in failed"
            description={error}
            onDismiss={() => setError(null)}
          />
        </div>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Signing in…' : 'Sign in'}
      </button>

      {/*
        Hesap oluşturma çağrısı — cümle biçiminde (Efendim'in beğendiği
        "Don't have an account? Sign Up" kalıbı). Eskiden iki bağlantı yan
        yanaydı ("şifremi unuttum" + "hesap oluştur"); "şifremi unuttum"
        artık şifre alanının hemen altında, ait olduğu yerde (§16 grouping:
        kontrol etkilediği şeyin yanında durur).
      */}
      <p className={styles.switchLine}>
        Don’t have an account?{' '}
        <Link className={styles.linkAccent} href="/register">
          Sign up
        </Link>
      </p>
    </form>
  )
}
