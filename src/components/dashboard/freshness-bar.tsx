'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, RefreshCw } from 'lucide-react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import styles from './freshness-bar.module.css'

interface FreshnessBarProps {
  lastSyncLabel: string | null
}

export function FreshnessBar({ lastSyncLabel }: FreshnessBarProps) {
  const router = useRouter()
  const reduced = usePrefersReducedMotion()
  const [isPending, startTransition] = useTransition()
  const [cooldown, setCooldown] = useState(false)

  const busy = isPending || cooldown

  async function handleRefresh() {
    if (busy) return
    setCooldown(true)
    try {
      await fetch('/api/spotify/sync', { method: 'POST' })
    } catch {
      // Hata durumunda da router.refresh() çalışsın
    }
    startTransition(() => {
      router.refresh()
    })
    window.setTimeout(() => setCooldown(false), 5000)
  }

  return (
    <div className={styles.bar} role="status" aria-live="polite">
      <span className={styles.statusPill}>
        <span
          className={`${styles.dot} ${lastSyncLabel ? styles.dotFresh : styles.dotIdle}`}
          aria-hidden
        />
        <span className={styles.label}>
          {lastSyncLabel
            ? `Last updated: ${lastSyncLabel}`
            : 'No update yet'}
        </span>
      </span>
      <button
        type="button"
        className={styles.refreshBtn}
        onClick={handleRefresh}
        disabled={busy}
        aria-busy={busy}
      >
        {busy ? (
          reduced ? (
            <RefreshCw size={14} strokeWidth={1.5} aria-hidden />
          ) : (
            <Loader2 size={14} strokeWidth={1.5} className={styles.spin} aria-hidden />
          )
        ) : (
          <RefreshCw size={14} strokeWidth={1.5} aria-hidden />
        )}
        Refresh
      </button>
    </div>
  )
}
