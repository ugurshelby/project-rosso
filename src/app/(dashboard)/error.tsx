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
    // Faz 8'de structured logger'a bağlanacak (PII redaction'lı).
    console.error(error)
  }, [error])

  return (
    <div className={styles.wrapper}>
      <span className={styles.code}>Hata</span>
      <h1 className={styles.title}>Bir şeyler ters gitti</h1>
      <p className={styles.description}>
        Bu sayfa yüklenemedi. Tekrar dene; sorun sürerse biraz sonra geri gel.
      </p>
      <button className={styles.cta} onClick={reset} type="button">
        Tekrar dene
      </button>
    </div>
  )
}
