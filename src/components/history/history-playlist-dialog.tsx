'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { X, ListPlus } from 'lucide-react'
import styles from './history.module.css'

interface HistoryPlaylistDialogProps {
  open: boolean
  onClose: () => void
  rangeLabel: string
}

/**
 * "Playlist oluştur" diyaloğu. stats.fm'de bu ekran ayrı bir playlist motoru
 * kurar; Rosso'da AYRI bir sistem KURMUYORUZ — mevcut Otomasyonlar
 * (`auto_playlist_rules`, /settings/automations) zaten "top ay/yıl → playlist"
 * yapıyor. Bu diyalog kullanıcıyı oraya, bağlamı koruyarak yönlendirir
 * (paralel ikilik yaratmadan — Efendim ilkesi).
 */
export function HistoryPlaylistDialog({ open, onClose, rangeLabel }: HistoryPlaylistDialogProps) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className={styles.dialogOverlay} onClick={onClose} role="presentation">
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-playlist-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.dialogClose} onClick={onClose} aria-label="Kapat">
          <X size={18} />
        </button>
        <div className={styles.dialogIcon} aria-hidden>
          <ListPlus size={22} />
        </div>
        <h2 id="history-playlist-title" className={styles.dialogTitle}>
          En çok dinlediklerinden playlist
        </h2>
        <p className={styles.dialogText}>
          Şu anki görünümündeki ({rangeLabel}) en çok dinlediklerinden otomatik
          güncellenen bir çalma listesi oluştur. Zaman aralığını, sıralamayı ve
          uzunluğu Otomasyonlar bölümünden ayarlarsın; her gece kendini yeniler.
        </p>
        <Link href="/settings/automations" className={styles.dialogCta}>
          Otomasyonlar&apos;da oluştur
        </Link>
      </div>
    </div>
  )
}
