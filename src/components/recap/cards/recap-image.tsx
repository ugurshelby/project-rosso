'use client'

import { useState } from 'react'

/**
 * KATMAN 6 (2026-07-25): recap kartlarında ham `<img src={image_url}>` kullanılıyordu
 * — `image_url` null'a düşünce veya URL kırıkken tarayıcının "kırık görsel" ikonu
 * çıkıyordu (bug raporu: placeholder/asset mismatch). Bu sarmalayıcı:
 *   - src yoksa → sessiz fallback (kırık ikon yok)
 *   - yükleme hatasında (onError) → fallback'e düşer
 * ID-tabanlı kesin eşleme zaten payload'da (spotify_id ile donmuş image_url);
 * bu bileşen o eşleşme boş/kırık olduğunda kullanıcıya bozuk kare göstermez.
 */
interface RecapImageProps {
  src: string | null | undefined
  alt?: string
  className?: string
  /** Görsel yoksa/kırıksa gösterilecek (varsayılan: nötr placeholder kutusu). */
  fallback?: React.ReactNode
}

export function RecapImage({ src, alt = '', className, fallback }: RecapImageProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return <>{fallback ?? <span className={className} aria-hidden data-recap-img-fallback />}</>
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}
