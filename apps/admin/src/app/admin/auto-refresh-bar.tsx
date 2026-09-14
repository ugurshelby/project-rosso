'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export function AutoRefreshBar() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [intervalSec, setIntervalSec] = useState<number>(30)
  const [lastUpdated, setLastUpdated] = useState<string>('')

  useEffect(() => {
    setLastUpdated(new Date().toLocaleTimeString())
  }, [])

  function handleRefresh() {
    startTransition(() => {
      router.refresh()
      setLastUpdated(new Date().toLocaleTimeString())
    })
  }

  useEffect(() => {
    if (intervalSec <= 0) return

    const timer = setInterval(() => {
      startTransition(() => {
        router.refresh()
        setLastUpdated(new Date().toLocaleTimeString())
      })
    }, intervalSec * 1000)

    return () => clearInterval(timer)
  }, [intervalSec, router])

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '10px 16px',
        marginBottom: '24px',
        backgroundColor: 'var(--admin-surface)',
        border: '1px solid var(--admin-border)',
        borderRadius: '6px',
        fontSize: '12px',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span
          style={{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: intervalSec > 0 ? 'var(--admin-ok)' : 'var(--admin-text-dim)',
            boxShadow: intervalSec > 0 ? '0 0 8px var(--admin-ok)' : 'none',
          }}
        />
        <span style={{ fontWeight: 600, color: 'var(--admin-text)' }}>
          {intervalSec > 0 ? `Live Monitoring (${intervalSec}s)` : 'Live Monitoring (Paused)'}
        </span>
        {lastUpdated && (
          <span style={{ color: 'var(--admin-text-dim)', marginLeft: '6px' }}>
            · Updated: {lastUpdated}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          <span style={{ color: 'var(--admin-text-dim)', marginRight: '4px' }}>Interval:</span>
          {[
            { label: 'Off', val: 0 },
            { label: '15s', val: 15 },
            { label: '30s', val: 30 },
            { label: '60s', val: 60 },
          ].map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setIntervalSec(item.val)}
              style={{
                backgroundColor: intervalSec === item.val ? 'var(--admin-accent)' : '#1a1f24',
                color: intervalSec === item.val ? '#0b0d0f' : 'var(--admin-text)',
                border: '1px solid var(--admin-border)',
                borderRadius: '3px',
                padding: '3px 8px',
                fontSize: '11px',
                fontWeight: intervalSec === item.val ? 600 : 400,
                cursor: 'pointer',
              }}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isPending}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#262c31',
            color: 'var(--admin-text)',
            border: '1px solid var(--admin-border)',
            borderRadius: '4px',
            padding: '4px 10px',
            fontSize: '11px',
            fontWeight: 500,
            cursor: isPending ? 'not-allowed' : 'pointer',
            opacity: isPending ? 0.6 : 1,
          }}
        >
          {isPending ? 'Refreshing...' : '↻ Refresh now'}
        </button>
      </div>
    </div>
  )
}
