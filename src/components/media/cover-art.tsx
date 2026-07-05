'use client'

import { useEffect, useRef, useState } from 'react'
import styles from './cover-art.module.css'

/**
 * Lazy platform görseli (Fable 5 görsel sistemi 2026-07-05).
 *
 * ToS-uyumlu runtime proxy: görsel URL'si DB'de tutulmaz. Bileşen ekrana
 * girince (IntersectionObserver) `/api/images/{kind}/{id}`'den çeker; böylece
 * 100+ track'te yalnızca görünür olanlar istek atar. Placeholder → fade-in.
 *
 * Aynı görsel için modül-içi kısa cache (aynı id'yi iki kez çekmez).
 */

type CoverKind = 'track' | 'artist' | 'playlist'

interface CoverArtProps {
  kind: CoverKind
  /**
   * track/playlist için Rosso DB id'si (path'e gider).
   * artist için sanatçı ADI (query param `?name=` olarak gider — id yok,
   * spotify_artist_ids köprüsü sunucuda kurulur).
   */
  id: string
  /** İstenen kenar boyutu (px) — en yakın Spotify boyutu seçilir */
  size?: number
  /** Görsel yokken gösterilecek placeholder (ör. platform ikonu) */
  fallback: React.ReactNode
  alt?: string
  className?: string
  rounded?: boolean
}

interface SpotifyImage {
  url: string
  width: number | null
  height: number | null
}

// Modül-içi cache: id → url (veya null = görsel yok). Runtime, kalıcı değil.
const _cache = new Map<string, string | null>()

function pickImage(images: SpotifyImage[], targetSize: number): string | null {
  if (images.length === 0) return null
  // width null olabilir (Spotify playlist kapakları): null'ları en sona koy,
  // hedef boyuta en yakın (ondan büyük tercih) görseli seç.
  const withW = images.filter((im): im is SpotifyImage & { width: number } => typeof im.width === 'number')
  if (withW.length === 0) return images[0]!.url // boyut bilinmiyor → ilkini al
  const sorted = withW.sort((a, b) => a.width - b.width)
  const bigEnough = sorted.find((im) => im.width >= targetSize)
  return (bigEnough ?? sorted[sorted.length - 1]!).url
}

export function CoverArt({
  kind,
  id,
  size = 64,
  fallback,
  alt = '',
  className,
  rounded,
}: CoverArtProps) {
  const cacheKey = `${kind}:${id}`
  const [url, setUrl] = useState<string | null>(() => _cache.get(cacheKey) ?? null)
  // resolved: fetch tamamlandı mı? Cache'te giriş VARSA (url veya kesin-null)
  // sonuç bellidir. Aksi halde henüz çekiliyor → skeleton göster.
  const [resolved, setResolved] = useState<boolean>(() => _cache.has(cacheKey))
  const [loaded, setLoaded] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    // Zaten cache'te (url veya kesin-yok) ise fetch etme. id/kind değiştiğinde
    // state'i cache sonucuna göre eşitlemek gerekir; setState burada bilinçli.
    if (_cache.has(cacheKey)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setUrl(_cache.get(cacheKey) ?? null)
      setResolved(true)
      return
    }
    setResolved(false)

    const el = ref.current
    if (!el) return

    let cancelled = false
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return
        observer.disconnect()

        void (async () => {
          try {
            // artist: isim query param'ı; track/playlist: path id.
            const endpoint =
              kind === 'artist'
                ? `/api/images/artist?name=${encodeURIComponent(id)}`
                : `/api/images/${kind}/${id}`
            const res = await fetch(endpoint)
            if (!res.ok) {
              _cache.set(cacheKey, null)
              if (!cancelled) setResolved(true)
              return
            }
            const data = (await res.json()) as { images?: SpotifyImage[] }
            const picked = pickImage(data.images ?? [], size)
            _cache.set(cacheKey, picked)
            if (!cancelled) {
              setUrl(picked)
              setResolved(true)
            }
          } catch {
            _cache.set(cacheKey, null)
            if (!cancelled) setResolved(true)
          }
        })()
      },
      { rootMargin: '200px' }, // ekrana girmeden biraz önce çek
    )

    observer.observe(el)
    return () => {
      cancelled = true
      observer.disconnect()
    }
  }, [cacheKey, kind, id, size])

  return (
    <span
      ref={ref}
      className={`${styles.wrap} ${rounded ? styles.rounded : ''} ${className ?? ''}`}
      style={{ width: size, height: size }}
    >
      {url ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={url}
            alt={alt}
            className={`${styles.img} ${loaded ? styles.imgLoaded : ''}`}
            onLoad={() => setLoaded(true)}
            loading="lazy"
            draggable={false}
          />
          {/* Görsel decode edilene kadar shimmer */}
          {!loaded && <span className={styles.skeleton} aria-hidden="true" />}
        </>
      ) : !resolved ? (
        // Henüz çekiliyor (fetch/observer sürüyor) → yükleniyor hissi
        <span className={styles.skeleton} aria-hidden="true" />
      ) : (
        // Kesin görsel yok → durağan fallback ikonu
        <span className={styles.placeholder}>{fallback}</span>
      )}
    </span>
  )
}
