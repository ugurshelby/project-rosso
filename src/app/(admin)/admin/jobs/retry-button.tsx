'use client'
import { useState } from 'react'

export function RetryButton({ jobId }: { jobId: string }) {
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  async function handleRetry() {
    setLoading(true)
    try {
      const res = await fetch(`/api/admin/jobs/${jobId}/retry`, { method: 'POST' })
      if (res.ok) setDone(true)
    } finally {
      setLoading(false)
    }
  }

  if (done) return <span style={{ color: 'var(--admin-text-dim)', fontSize: '11px' }}>Kuyruğa alındı</span>

  return (
    <button
      onClick={handleRetry}
      disabled={loading}
      style={{
        backgroundColor: 'transparent',
        border: '1px solid var(--admin-border)',
        borderRadius: '3px',
        padding: '3px 8px',
        color: 'var(--admin-text)',
        fontSize: '11px',
        cursor: 'pointer',
      }}
    >
      {loading ? '...' : 'Retry'}
    </button>
  )
}
