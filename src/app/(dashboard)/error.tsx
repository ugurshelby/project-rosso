'use client'

import { useEffect } from 'react'
import styles from '../status-page.module.css'

// Dashboard hata sınırı — design.md tonu (özür dilemez, ne yapılacağını söyler).
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    // Structured logger'a ilet (PII redaction sunucu tarafında uygulanır).
    void fetch('/api/log/client-error', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        message: error.message,
        digest: error.digest,
        path: typeof window !== 'undefined' ? window.location.pathname : undefined,
      }),
    }).catch(() => {
      // Log iletimi başarısız olursa kullanıcı akışı etkilenmez.
    })
  }, [error])

  return (
    <div className={styles.wrapper}>
      <span className={styles.code}>Error</span>
      <h1 className={styles.title}>Something went wrong</h1>
      <p className={styles.description}>
        This page couldn’t load. Try again; if it keeps happening, come back in a bit.
      </p>
      <button className={styles.cta} onClick={reset} type="button">
        Try again
      </button>
    </div>
  )
}
