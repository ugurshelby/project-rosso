'use client'
import { useState } from 'react'

export function CooldownDeleteButton({ provider }: { provider: string }) {
  const [loading, setLoading] = useState(false)
  const [deleted, setDeleted] = useState(false)

  async function handleDelete() {
    if (!confirm(`${provider} kotasını sil?`)) return
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/cooldowns/${provider}`, { method: 'DELETE' })
      if (res.ok) setDeleted(true)
    } finally {
      setLoading(false)
    }
  }

  if (deleted) return <span style={{ color: 'var(--admin-text-dim)', fontSize: '11px' }}>Silindi</span>

  return (
    <button
      onClick={handleDelete}
      disabled={loading}
      style={{
        backgroundColor: 'transparent',
        border: '1px solid var(--admin-border)',
        borderRadius: '3px',
        padding: '3px 8px',
        color: 'var(--admin-err)',
        fontSize: '11px',
        cursor: 'pointer',
      }}
    >
      {loading ? '...' : 'Temizle'}
    </button>
  )
}
