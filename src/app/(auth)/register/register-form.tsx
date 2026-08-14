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

      <AuthField
        id="displayName"
        label="Görünen ad"
        icon="name"
        autoComplete="name"
        value={displayName}
        onChange={setDisplayName}
        disabled={loading}
        placeholder="Adın"
      />

      <AuthField
        id="email"
        label="E-posta"
        icon="email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={setEmail}
        disabled={loading}
        placeholder="sen@ornek.com"
      />

      <AuthPasswordField
        id="password"
        label="Şifre"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        disabled={loading}
        placeholder="En az 8 karakter"
      />

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <button className={styles.submit} type="submit" disabled={loading}>
        {loading ? 'Hesap oluşturuluyor…' : 'Hesap oluştur'}
      </button>

      <p className={styles.switchLine}>
        Zaten hesabın var mı?{' '}
        <Link className={styles.linkAccent} href="/login">
          Giriş yap
        </Link>
      </p>
    </form>
  )
}
