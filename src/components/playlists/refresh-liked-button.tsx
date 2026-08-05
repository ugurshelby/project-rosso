'use client'

import { useState, useTransition } from 'react'
import { RefreshCw } from 'lucide-react'
import { refreshLikedSongs } from '@/lib/library/like-action'
import styles from './refresh-liked-button.module.css'

/**
 * "Tazele" — Spotify'daki beğenileri Rosso'ya çeker.
 *
 * Neden var: beğeniler Account Data ZIP'inden geldi; ZIP bir fotoğraf.
 * ZIP tarihinden sonra Spotify'da beğenilen hiçbir şey Rosso'da yoktu
 * (ölçüldü: 41 eksik). Bu düğme farkı kapatır.
 *
 * ⚠ Sonuç MUTLAKA gösterilir — "0 yeni" bile. Sessizce biten bir tazeleme
 * kullanıcıya "çalıştı mı?" dedirtir ve düğmeye tekrar bastırır; her basış
 * 54 Spotify isteği demek (§4.2).
 */

function waitLabel(seconds: number): string {
  if (seconds < 90) return `${seconds} saniye`
  const mins = Math.round(seconds / 60)
  if (mins < 90) return `${mins} dakika`
  return `${Math.round(mins / 60)} saat`
}

export function RefreshLikedButton() {
  const [message, setMessage] = useState<string | null>(null)
  const [isError, setIsError] = useState(false)
  const [pending, startTransition] = useTransition()

  function onClick() {
    setMessage(null)
    setIsError(false)

    startTransition(async () => {
      const res = await refreshLikedSongs()

      if (res.ok) {
        setIsError(false)
        const parcalar: string[] = []
        if (res.added > 0) parcalar.push(`${res.added} yeni beğeni`)
        if (res.removed > 0) parcalar.push(`${res.removed} kaldırılmış`)
        setMessage(
          parcalar.length > 0
            ? `${parcalar.join(' · ')} eklendi.`
            : 'Zaten güncel — Spotify’la aynı.',
        )
        return
      }

      setIsError(true)
      if (res.reason === 'blocked') {
        setMessage(`Spotify şu an yoğun — ${waitLabel(res.retryAfterSeconds)} sonra dene.`)
      } else if (res.reason === 'scope_missing') {
        setMessage('Spotify iznini yenilemen gerekiyor (Ayarlar → Platform Bağlantıları).')
      } else if (res.reason === 'no_token') {
        setMessage('Spotify bağlantın gerekiyor.')
      } else {
        setMessage('Tazelenemedi.')
      }
    })
  }

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className={styles.btn}
        aria-label="Beğenileri Spotify'dan tazele"
      >
        <RefreshCw
          size={15}
          strokeWidth={2}
          aria-hidden
          className={pending ? styles.spin : undefined}
        />
        {pending ? 'Tazeleniyor…' : 'Tazele'}
      </button>
      {message && (
        <span
          className={`${styles.msg} ${isError ? styles.msgError : ''}`}
          role={isError ? 'alert' : 'status'}
        >
          {message}
        </span>
      )}
    </div>
  )
}
