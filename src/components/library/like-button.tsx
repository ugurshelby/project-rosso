'use client'

import { useState, useTransition } from 'react'
import { Heart } from 'lucide-react'
import { toggleTrackLike } from '@/lib/library/like-action'
import { useToast } from '@/components/ui/toast'
import styles from './like-button.module.css'

/**
 * A5 — Beğen / beğeniden kaldır butonu.
 *
 * İyimser güncelleme (optimistic): kalp anında dolar, Spotify çağrısı arkada
 * gider. Başarısız olursa **geri alınır** ve sebep söylenir — sessizce eski
 * hâle dönmek kullanıcıya "tıklamadım mı?" dedirtir.
 *
 * ⚠ Rate-limit hâlinde özel mesaj: "sonra dene" değil, NE KADAR sonra.
 * Belirsiz bekleme, kullanıcıyı butona tekrar tekrar bastırır — cezayı besler.
 */

interface Props {
  spotifyTrackId: string | null
  initialLiked: boolean
  title: string
}

function waitLabel(seconds: number): string {
  if (seconds < 90) return `${seconds} saniye`
  const mins = Math.round(seconds / 60)
  if (mins < 90) return `${mins} dakika`
  return `${Math.round(mins / 60)} saat`
}

export function LikeButton({ spotifyTrackId, initialLiked, title }: Props) {
  const [liked, setLiked] = useState(initialLiked)
  const [error, setError] = useState<string | null>(null)
  const [needsReconnect, setNeedsReconnect] = useState(false)
  const [pending, startTransition] = useTransition()
  const { toast } = useToast()

  // Spotify id yoksa beğeni yazılamaz (ZIP'ten gelmiş ama katalogda eşleşmemiş).
  // Buton hiç gösterilmez — tıklanınca hata veren bir buton, olmayan butondan kötü.
  if (!spotifyTrackId) return null

  function onClick(opts?: { sessiz?: boolean }) {
    const next = !liked
    setLiked(next) // iyimser
    setError(null)

    startTransition(async () => {
      const res = await toggleTrackLike(spotifyTrackId!, next)
      if (res.ok) {
        /**
         * 🔴 KALDIRMA GERİ ALINABİLİR OLMALI (2026-08-14 kullanıcı testi, Ş-29).
         * 2.686 şarkılık listede her satırda bir kaldır butonu var; yanlış tıklama
         * şarkıyı Spotify beğenilerinden çıkarıyor ve arayüzde geri dönüş yolu yoktu.
         * Efendim'in kararı: onay diyaloğu DEĞİL (her tıklamada sormak sürtünme
         * yaratır) → 5 saniyelik "Geri al" toast'ı.
         * Yalnız KALDIRMADA gösterilir; beğenmek zaten yıkıcı değil.
         * `sessiz`: geri alma çağrısının kendisi yeni toast doğurmasın (döngü).
         */
        if (!next && !opts?.sessiz) {
          toast('info', `"${title}" beğenilerden kaldırıldı.`, {
            durationMs: 5000,
            action: { label: 'Geri al', onAction: () => onClick({ sessiz: true }) },
          })
        }
        return
      }

      setLiked(!next) // geri al
      if (res.reason === 'blocked') {
        setError(`Spotify şu an yoğun — ${waitLabel(res.retryAfterSeconds)} sonra dene.`)
      } else if (res.reason === 'no_token') {
        setError('Spotify bağlantın gerekiyor.')
      } else if (res.reason === 'scope_missing') {
        // Beklemek çözmez — izin eksik. Kullanıcıyı doğrudan çözüme gönder.
        setNeedsReconnect(true)
      } else {
        setError('Kaydedilemedi.')
      }
    })
  }

  return (
    <span className={styles.wrap}>
      <button
        type="button"
        onClick={() => onClick()}
        disabled={pending}
        className={`${styles.btn} ${liked ? styles.btnOn : ''}`}
        aria-pressed={liked}
        aria-label={liked ? `${title} — beğeniden kaldır` : `${title} — beğen`}
        title={liked ? 'Beğeniden kaldır' : 'Beğen'}
      >
        <Heart size={16} strokeWidth={2} fill={liked ? 'currentColor' : 'none'} />
      </button>
      {/* İzin eksikse hata metni değil ÇÖZÜM gösterilir — "Kaydedilemedi"
          kullanıcıyı butona tekrar bastırırdı, oysa tekrar denemek hiç
          çalışmaz. Bağlantı ayarlar sayfasına götürür. */}
      {needsReconnect ? (
        <a href="/settings/platforms" className={styles.error} role="alert">
          Spotify iznini yenile
        </a>
      ) : (
        error && (
          <span className={styles.error} role="alert">
            {error}
          </span>
        )
      )}
    </span>
  )
}
