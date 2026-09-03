'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from '@rosso/shared-types'

export default function AdminLoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      /*
       * Brute-force kapısı (2026-08-13, FAZ GÜVENLİK).
       *
       * Bu çağrı Supabase'e gitmeden ÖNCE yapılır: parola denemeleri
       * daha önce hiçbir sınırdan geçmiyordu (web'de iki katman vardı,
       * admin'de sıfır). Sunucu 429 dönerse deneme Supabase'e hiç
       * ulaşmaz.
       */
      const guard = await fetch('/api/admin/login-guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, action: 'check' }),
      })
      if (guard.status === 429) {
        const retryAfter = Number(guard.headers.get('Retry-After') ?? 0)
        const dk = Math.max(1, Math.ceil(retryAfter / 60))
        setError(`Too many failed attempts. Try again in ${dk} minutes.`)
        return
      }

      const supabase = createBrowserClient<Database>(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      )
      const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) {
        setError('Email or password is wrong.')
        return
      }

      // Başarılı giriş — sayacı sıfırla ki sonraki oturumda kilit kalmasın.
      void fetch('/api/admin/login-guard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, action: 'success' }),
      })

      router.replace('/admin')
      router.refresh()
    } catch {
      setError('Connection error.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        minHeight: '100dvh',
        backgroundColor: '#0a0a0a',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#e8e8e8',
        fontFamily: 'sans-serif',
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '300px',
        }}
      >
        <div style={{ fontSize: '12px', color: '#8a8a8a', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Rosso Admin
        </div>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          autoFocus
          required
          style={inputStyle}
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          required
          style={inputStyle}
        />
        {error && (
          <div role="alert" style={{ color: '#f5f5f5', fontSize: '12px', textAlign: 'center' }}>
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: loading ? '#2a2a2a' : '#ffffff',
            color: '#0a0a0a',
            border: 'none',
            borderRadius: '4px',
            padding: '12px',
            fontSize: '14px',
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Signing in...' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  backgroundColor: '#161616',
  border: '1px solid #2a2a2a',
  borderRadius: '4px',
  padding: '12px 16px',
  color: '#e8e8e8',
  fontSize: '14px',
  outline: 'none',
}
