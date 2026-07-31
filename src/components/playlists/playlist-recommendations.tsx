'use client'

import { useCallback, useState, useTransition } from 'react'
import Link from 'next/link'
import { Disc3, RefreshCw, Loader2, Plus, Check } from 'lucide-react'
import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion'
import { CoverArt } from '@/components/media/cover-art'
import type { PlaylistRecommendation } from '@/lib/playlists/recommendations'
import { refreshPlaylistRecommendations } from '@/lib/playlists/recommendations-action'
import styles from './playlist-recommendations.module.css'

type AddState = 'idle' | 'adding' | 'added' | 'error'

/**
 * FAZ 7 (B21) — "Sana göre buraya ait" bento bölümü.
 *
 * Spotify'ın "You might also like" grid'inin Rosso karşılığı. İki öneri türü
 * (v1.1, 2026-07-18): 'loved' = kullanıcının zaten dinlediği, bu listenin tür
 * DNA'sına uyan şarkılar; 'artist_discovery' = sevdiği sanatçıların henüz
 * keşfetmediği şarkıları (katalog-sınırlı v1, migration 0114).
 *
 * Değişiklik (Efendim, 2026-07-11): kartlara kapak görseli eklendi (CoverArt
 * runtime proxy — `tracks`'te URL tutulmaz, ToS gereği çalışma anında çekilir).
 * Kart artık Spotify'a değil, şarkı DETAY sayfasına götürür.
 * Değişiklik (Efendim, 2026-07-18): 6→5 kart + Refresh butonu.
 */

interface Props {
  playlistId: string
  recommendations: PlaylistRecommendation[]
  /**
   * `playlist_reco_pkg` henüz üretilmedi (playlist ilk kez açılıyor).
   * Öneri YOK demek değil — BİLİNMİYOR demek. Bölüm gizlenmez, durum gösterilir
   * (§12.4-A); kullanıcı girdiği an damga yazılır, ertesi gece paket gelir.
   */
  preparing?: boolean
}

const REASON_LABEL: Record<PlaylistRecommendation['reason'], string> = {
  loved: 'zaten seviyorsun',
  artist_discovery: 'keşfet',
  // P0.6 — Faz 2: kullanıcının dinleme geçmişi okunmadı, öneri global
  // katalogdan tür/dil yakınlığıyla geldi. "Kaç kez dinledin" bilgisi YOK
  // (Efendim: "zipi yokmuş gibi davranıyoruz").
  catalog: 'bu listeye yakın',
}

/**
 * "N kez dinledin" etiketi yalnız `loved` önerilerinde anlamlı — orada sayı
 * kullanıcının GERÇEK dinleme geçmişinden gelir. `catalog` ve
 * `artist_discovery` önerilerinde `playCount` 0'dır; sayı göstermek Faz 2'de
 * ZIP verisi varmış izlenimi yaratırdı.
 */
function reasonText(rec: PlaylistRecommendation): string {
  if (rec.reason === 'loved') {
    return `${rec.playCount.toLocaleString('tr-TR')} kez dinledin`
  }
  return REASON_LABEL[rec.reason]
}

export function PlaylistRecommendations({
  playlistId,
  recommendations: initial,
  preparing = false,
}: Props) {
  const [items, setItems] = useState(initial)
  const [pending, startTransition] = useTransition()
  const [addState, setAddState] = useState<Record<string, AddState>>({})
  const reduced = usePrefersReducedMotion()

  function handleRefresh() {
    startTransition(async () => {
      const next = await refreshPlaylistRecommendations(
        playlistId,
        items.map((r) => r.trackId),
      )
      if (next.length > 0) {
        setItems(next)
        setAddState({}) // yeni öneriler → ekleme durumları sıfırlanır
      }
    })
  }

  // Şarkıyı playliste ekle (Efendim 2026-07-27): Rosso'da en alta + Spotify'a
  // anında (API route). "added" olunca öneri listeden düşer (artık listede).
  const handleAdd = useCallback(
    async (trackId: string) => {
      setAddState((s) => ({ ...s, [trackId]: 'adding' }))
      try {
        const res = await fetch('/api/playlists/add-track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ playlistId, trackId }),
        })
        if (!res.ok) throw new Error('add failed')
        setAddState((s) => ({ ...s, [trackId]: 'added' }))
        // Eklenen şarkı artık bu listede — kısa bir onaydan sonra öneriden çıkar.
        setTimeout(() => {
          setItems((prev) => prev.filter((r) => r.trackId !== trackId))
        }, 900)
      } catch {
        setAddState((s) => ({ ...s, [trackId]: 'error' }))
      }
    },
    [playlistId],
  )

  // ⚠ 2026-08-01 (paket #7): "hazırlanıyor" ile "öneri yok" AYRI durumlar.
  // Paket henüz üretilmediyse öneri sayısı sıfır DEĞİL, BİLİNMİYOR — bölümü
  // gizlemek "bu listeye önerimiz yok" demek olurdu ki yanlış (§12.4-A).
  if (preparing && items.length === 0) {
    return (
      <section className={styles.section} aria-labelledby="reco-title">
        <div className={styles.header}>
          <div>
            <h2 id="reco-title" className={styles.title}>
              Sana göre buraya ait
            </h2>
            <p className={styles.subtitle} role="status">
              Öneriler hazırlanıyor — bu liste birazdan dolacak.
            </p>
          </div>
        </div>
      </section>
    )
  }

  // Dürüstlük ilkesi: öneri yoksa bölüm HİÇ render edilmez.
  if (items.length === 0) return null

  return (
    <section className={styles.section} aria-labelledby="reco-title">
      <div className={styles.header}>
        <div>
          <h2 id="reco-title" className={styles.title}>
            Sana göre buraya ait
          </h2>
          <p className={styles.subtitle}>Zaten sevdiğin ve keşfedebileceğin, bu listede olmayan şarkılar</p>
        </div>
        <button
          type="button"
          className={styles.refreshBtn}
          onClick={handleRefresh}
          disabled={pending}
          aria-busy={pending}
          aria-label="Önerileri yenile"
        >
          {pending ? (
            reduced ? (
              <RefreshCw size={15} strokeWidth={1.75} aria-hidden />
            ) : (
              <Loader2 size={15} strokeWidth={1.75} className={styles.spin} aria-hidden />
            )
          ) : (
            <RefreshCw size={15} strokeWidth={1.75} aria-hidden />
          )}
          Yenile
        </button>
      </div>

      <div className={styles.grid}>
        {items.map((rec) => {
          const artist = rec.artists[0] ?? 'Bilinmeyen sanatçı'
          const state = addState[rec.trackId] ?? 'idle'

          return (
            <div key={rec.trackId} className={styles.card}>
              {/* Kart gövdesi şarkı detayına götürür (Link içine buton konamaz —
                  ekle butonu Link'in DIŞINDA, kartın köşesinde). */}
              <Link
                className={styles.cardLink}
                href={`/track/${rec.trackId}`}
                aria-label={`${rec.title} — ${artist}`}
              >
                <div className={styles.cardArt}>
                  <CoverArt
                    kind="track"
                    id={rec.trackId}
                    size={112}
                    alt=""
                    fallback={<Disc3 size={18} strokeWidth={1.5} />}
                  />
                </div>

                <span className={styles.trackTitle} title={rec.title}>
                  {rec.title}
                </span>
                <span className={styles.artist} title={artist}>
                  {artist}
                </span>
                <div className={styles.meta}>
                  {rec.genres.slice(0, 2).map((g) => (
                    <span key={g} className={styles.genre}>
                      {g}
                    </span>
                  ))}
                  <span className={rec.reason === 'loved' ? styles.plays : styles.discoveryTag}>
                    {reasonText(rec)}
                  </span>
                </div>
              </Link>

              {/* Playliste ekle — Rosso'da en alta + Spotify'a anında (Efendim). */}
              <button
                type="button"
                className={styles.addBtn}
                onClick={() => handleAdd(rec.trackId)}
                disabled={state === 'adding' || state === 'added'}
                aria-label={
                  state === 'added' ? `${rec.title} eklendi` : `${rec.title} şarkısını bu listeye ekle`
                }
                data-state={state}
              >
                {state === 'adding' ? (
                  reduced ? <Plus size={16} strokeWidth={2} aria-hidden /> : <Loader2 size={16} strokeWidth={2} className={styles.spin} aria-hidden />
                ) : state === 'added' ? (
                  <Check size={16} strokeWidth={2.5} aria-hidden />
                ) : (
                  <Plus size={16} strokeWidth={2} aria-hidden />
                )}
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}
