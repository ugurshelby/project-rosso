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

// ── Toplu istek birleştirici — yalnız track (B2.3, 2026-07-19) ──
// Aynı anda görünür olan track kapakları (bir liste render'ında observer'lar
// aynı birkaç frame içinde tetiklenir) 40ms'lik pencerede biriktirilip tek
// /api/images/tracks?ids=... çağrısında birleşir: 20 kapak = 20 auth'lu istek
// yerine 1. Batch yalnız DB-cache'li görselleri bilir; cache'te olmayanlar
// (missing) mevcut tekil uca düşer — canlı Spotify çekme + arka plan Storage
// cache davranışı orada, birebir korunur. Artist/playlist tekil yolda kalır
// (artist isim-köprülü ayrı uç, playlist nadiren liste halinde).
const BATCH_WINDOW_MS = 40
const BATCH_MAX = 50

type ImageResolver = (images: SpotifyImage[] | null) => void
let pendingTrackBatch: Map<string, ImageResolver[]> | null = null
let batchTimer: ReturnType<typeof setTimeout> | null = null

async function fetchSingleTrackImages(id: string): Promise<SpotifyImage[] | null> {
  try {
    const res = await fetch(`/api/images/track/${id}`)
    if (!res.ok) return null
    const data = (await res.json()) as { images?: SpotifyImage[] }
    return data.images ?? null
  } catch {
    return null
  }
}

function flushTrackBatch() {
  const batch = pendingTrackBatch
  pendingTrackBatch = null
  if (batchTimer) {
    clearTimeout(batchTimer)
    batchTimer = null
  }
  if (!batch || batch.size === 0) return

  void (async () => {
    const ids = [...batch.keys()]
    let found: Record<string, SpotifyImage[]> = {}
    try {
      const res = await fetch(`/api/images/tracks?ids=${ids.join(',')}`)
      if (res.ok) {
        const data = (await res.json()) as { found?: Record<string, SpotifyImage[]> }
        found = data.found ?? {}
      }
    } catch {
      // Batch ucu düşerse hiçbir görsel kaybolmaz — hepsi tekil yola düşer.
    }

    for (const id of ids) {
      const resolvers = batch.get(id)!
      const images = found[id]
      if (images) {
        for (const r of resolvers) r(images)
      } else {
        // Cache'te yok (veya batch başarısız) → tekil uç: canlı Spotify +
        // arka planda Storage'a kalıcı kopya (bir sonraki açılış batch'ten gelir).
        void fetchSingleTrackImages(id).then((imgs) => {
          for (const r of resolvers) r(imgs)
        })
      }
    }
  })()
}

function requestTrackImages(id: string): Promise<SpotifyImage[] | null> {
  return new Promise((resolve) => {
    if (!pendingTrackBatch) pendingTrackBatch = new Map()
    const resolvers = pendingTrackBatch.get(id) ?? []
    resolvers.push(resolve)
    pendingTrackBatch.set(id, resolvers)

    if (pendingTrackBatch.size >= BATCH_MAX) {
      flushTrackBatch()
      return
    }
    if (!batchTimer) batchTimer = setTimeout(flushTrackBatch, BATCH_WINDOW_MS)
  })
}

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
            let images: SpotifyImage[] | null
            if (kind === 'track') {
              // B2.3: track istekleri toplu birleştiriciden geçer (üstte).
              images = await requestTrackImages(id)
            } else {
              // artist: isim query param'ı; playlist: path id — tekil yol.
              const endpoint =
                kind === 'artist'
                  ? `/api/images/artist?name=${encodeURIComponent(id)}`
                  : `/api/images/${kind}/${id}`
              const res = await fetch(endpoint)
              images = res.ok ? ((await res.json()) as { images?: SpotifyImage[] }).images ?? null : null
            }

            if (!images || images.length === 0) {
              _cache.set(cacheKey, null)
              if (!cancelled) setResolved(true)
              return
            }
            const picked = pickImage(images, size)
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
