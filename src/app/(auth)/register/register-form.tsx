'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { validateRegister } from '@/lib/auth/validation'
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
      setError('Kayıt tamamlanamadı — bilgileri kontrol edip tekrar dene.')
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
          <strong>{email}</strong> adresine bir doğrulama bağlantısı gönderdik.
          Bağlantıya tıklayıp hesabını etkinleştir, sonra giriş yap.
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
        <span className={styles.title}>Hesap oluştur</span>
        <span className={styles.subtitle}>Müzik arşivini kurmaya başla</span>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="displayName">
          Görünen ad
        </label>
        <input
          id="displayName"
          className={styles.input}
          type="text"
          autoComplete="name"
          required
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Adın"
        />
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

      <div className={styles.field}>
        <label className={styles.label} htmlFor="password">
          Şifre
        </label>
        <input
          id="password"
          className={styles.input}
          type="password"
          autoComplete="new-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="En az 8 karakter"
        />
      </div>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Hesap oluşturuluyor…' : 'Hesap oluştur'}
      </button>

      <div className={styles.meta}>
        <span className={styles.subtitle}>Zaten hesabın var mı?</span>
        <Link className={styles.linkAccent} href="/login">
          Giriş yap
        </Link>
      </div>
    </form>
  )
}
