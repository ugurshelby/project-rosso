'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function AdminVerifyPage() {
  const router = useRouter()
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      if (res.ok) {
        window.location.href = '/admin'
      } else if (res.status === 429) {
        setError('Too many attempts. Wait 15 minutes.')
      } else if (res.status === 401) {
        setError('Wrong PIN.')
        setPin('')
      } else {
        const data = await res.json().catch(() => ({})) as { error?: string }
        setError(data.error || 'Server error. Check environment variables.')
        setPin('')
      }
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
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
          width: '280px',
        }}
      >
        <div style={{ fontSize: '12px', color: '#8a8a8a', textAlign: 'center', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
          Admin access
        </div>
        <input
          type="password"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="6-digit PIN"
          autoFocus
          style={{
            backgroundColor: '#161616',
            border: '1px solid #2a2a2a',
            borderRadius: '4px',
            padding: '12px 16px',
            color: '#e8e8e8',
            fontSize: '20px',
            letterSpacing: '0.3em',
            textAlign: 'center',
            outline: 'none',
          }}
        />
        {error && (
          <div style={{ color: '#f5f5f5', fontSize: '12px', textAlign: 'center' }}>
            {error}
          </div>
        )}
        <button
          type="submit"
          disabled={pin.length !== 6 || loading}
          style={{
            backgroundColor: pin.length === 6 && !loading ? '#ffffff' : '#2a2a2a',
            color: '#0a0a0a',
            border: 'none',
            borderRadius: '4px',
            padding: '12px',
            fontSize: '14px',
            cursor: pin.length === 6 && !loading ? 'pointer' : 'not-allowed',
          }}
        >
          {loading ? 'Verifying...' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
