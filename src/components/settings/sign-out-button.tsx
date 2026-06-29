'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { LogOut } from 'lucide-react'

export function SignOutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleSignOut() {
    setLoading(true)
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/login')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--space-3)',
        width: '100%',
        background: 'none',
        border: 'none',
        padding: 0,
        cursor: loading ? 'wait' : 'pointer',
        textAlign: 'left',
      }}
    >
      <LogOut size={16} aria-hidden style={{ color: 'var(--color-text-tertiary)', flexShrink: 0 }} />
      <span style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', fontWeight: 'var(--font-medium)' }}>
        {loading ? 'Çıkış yapılıyor…' : 'Çıkış yap'}
      </span>
    </button>
  )
}
