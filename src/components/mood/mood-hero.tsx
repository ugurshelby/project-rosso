'use client'

import { useState } from 'react'
import type { CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { Plus, Check, Loader2, ExternalLink, RefreshCw } from 'lucide-react'
import type { MoodKey } from '@/lib/analytics/mood'
import { moodCoverSrc } from '@/lib/analytics/mood-cover-art'
import { moodExportDamgala, moodHaftalikSenkronAyarla } from '@/app/(dashboard)/playlists/mood/[key]/actions'
import { useCoverPalette } from '@/hooks/use-cover-palette'
import { PlaylistActionOverlay, type PlaylistActionState } from '@/components/playlists/playlist-action-overlay'
import styles from '@/components/playlists/playlist-detail.module.css'

interface MoodHeroProps {
  moodKey: MoodKey
  title: string
  tagline: string
  trackCount: number
  /**
   * Spotify'a en son aktarım (migration 0255). `null` = hiç aktarılmadı.
   * 🔴 ÖNCEDEN: durum yalnız React state'indeydi — sayfa yenilenince
   *    "eklendi" bilgisi kayboluyordu, kullanıcı tekrar ekleyebiliyordu.
   */
  exportedAt?: string | null
  /** Aktarılan playlist kimliği — "Spotify'da aç" bağlantısı için. */
  exportedPlaylistId?: string | null
  /**
   * Haftalık senkron açık mı (migration 0270, Efendim: "senkron et
   * seçeneğini de açarak haftalık olarak playlistin güncellenmesini
   * seçebilir"). Yalnız Spotify'a aktarılmışsa (`exportedPlaylistId` dolu)
   * gösterilir — henüz eklenmemiş bir mood'da senkron edecek playlist yok.
   */
  weeklySyncEnabled?: boolean
}

type AddState = 'idle' | 'loading' | 'done' | 'error'

/**
 * Mood detay hero — playlist detay hero'suyla (`PlaylistDetailHero`) AYNI
 * DOM/CSS iskeleti (`.heroBleed`/`.heroStage`/`.heroInfo`/`.heroActionStrip`,
 * `playlist-detail.module.css`).
 *
 * 2026-08-11 (Efendim, ekran görüntüsüyle yakaladı): "playlist sayfasındaki
 * playlistlerim ile mood sayfasındaki Rosso'nun önerilen playlistleri detay
 * sayfaları olarak aynı tasarımı kullanmalı" — eskiden `MoodHero` tamamen
 * ayrı bir bileşen+CSS'ti (`mood.module.css`, köşeli kart, farklı kapak
 * ölçüsü/gradient formülü). Artık TEK kaynak playlist hero'su; mood'un
 * kendine özgü kısmı yalnız action strip İÇERİĞİ (ekle/senkron CTA'ları).
 *
 * Renk zemini: playlist hero'suyla AYNI mekanizma — `useCoverPalette` gerçek
 * kapak görselinden (`moodCoverSrc`) örnekler, elle seçilmiş `--mood-tint`
 * yerine geçmez ama artık kullanılmıyor (tutarlılık playlist ile birebir).
 */
export function MoodHero({
  moodKey,
  title,
  tagline,
  trackCount,
  exportedAt = null,
  exportedPlaylistId = null,
  weeklySyncEnabled = false,
}: MoodHeroProps) {
  const router = useRouter()
  // Başlangıç durumu SUNUCUDAN gelir — sayfa yenilenince kaybolmaz (0255).
  const [addState, setAddState] = useState<AddState>(exportedAt ? 'done' : 'idle')
  const [message, setMessage] = useState<string | null>(null)
  const [syncOn, setSyncOn] = useState(weeklySyncEnabled)
  const [syncBusy, setSyncBusy] = useState(false)
  const [sonuc, setSonuc] = useState<PlaylistActionState>(null)

  const coverUrl = moodCoverSrc(moodKey)
  const palette = useCoverPalette(coverUrl)
  const heroStyle = {
    ...(palette.dominant ? { '--hero-color': palette.dominant } : {}),
    ...(palette.muted ? { '--hero-color-muted': palette.muted } : {}),
  } as CSSProperties

  async function toggleWeeklySync() {
    const next = !syncOn
    setSyncBusy(true)
    setSyncOn(next) // iyimser güncelleme — düşük riskli işlem (loading-states §3)
    const res = await moodHaftalikSenkronAyarla(moodKey, next)
    if (!res.ok) {
      setSyncOn(!next) // geri al
      setMessage(res.hata || 'Sync setting couldn’t be saved.')
    }
    setSyncBusy(false)
  }

  async function addToSpotify() {
    setAddState('loading')
    setMessage(null)
    try {
      const res = await fetch('/api/mood/create-playlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        /* ⚠ `excludeTrackIds` İSTEMCİDEN GÖNDERİLMEZ. Route'un kendi notu:
           *"Mood listesini SUNUCUDA üret — istemci track ID'si gönderemez
           (güvenlik + tutarlılık)."* Aynı gerekçe çıkarılanlar için de
           geçerli: sunucu `mood_workspace`'ten kendisi okur. */
        body: JSON.stringify({ moodKey, platforms: ['spotify'] }),
      })
      const data = await res.json()
      const outcome = data?.result?.outcomes?.[0]
      if (!res.ok || !outcome || outcome.status === 'failed') {
        throw new Error(data?.error ?? 'Couldn’t create')
      }
      setAddState('done')
      setMessage(`${outcome.trackCount} tracks added to Spotify.`)
      setSonuc('success')

      /* Damga AKTARIMDAN SONRA atılır — sıra önemli. Önce damgalayıp
         sonra Spotify çağrısı yapsaydık, çağrı patladığında kullanıcı
         "eklendi" görür ama aslında eklenmemiş olurdu. */
      void moodExportDamgala(moodKey, outcome.playlistId ?? undefined)

      // Kısa onay animasyonundan sonra doğrudan playlist detayına git
      // (Efendim: "o playlsite yönlendirme olmalı") — DB senkronu
      // başarısız olduysa (nadiren) mood sayfasında kal, "Spotify'da aç"
      // linki zaten yeterli bir çıkış yolu.
      if (outcome.playlistDbId) {
        setTimeout(() => {
          router.push(`/playlists/${outcome.playlistDbId}`)
        }, 900)
      } else {
        // DB senkronu başarısız oldu — yönlendirme yok, overlay kendi
        // kendine kapansın (aksi halde süresiz ekranda asılı kalırdı).
        setTimeout(() => setSonuc(null), 1600)
      }
    } catch (err) {
      setAddState('error')
      setSonuc('error')
      setMessage(err instanceof Error ? err.message : 'Something went wrong.')
      setTimeout(() => setSonuc(null), 1600)
    }
  }

  const isDone = addState === 'done'
  const isBusy = addState === 'loading'

  return (
    <header className={styles.hero} style={heroStyle}>
      {/* Tam-kenar zemin — playlist hero'suyla aynı gerekçe, bkz.
          playlist-detail.module.css `.heroBleed` yorumu. */}
      <div className={styles.heroBleed} aria-hidden />
      <div className={styles.heroStage}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={coverUrl} alt="" className={styles.heroCoverImg} />

        <div className={styles.heroInfo}>
          <span className={styles.heroEyebrow}>Rosso · Moment</span>
          <h1 className={styles.heroTitle}>{title}</h1>
          <p className={styles.heroDescription}>{tagline}</p>
          <p className={styles.heroMeta}>{trackCount} tracks · from your data</p>
        </div>
      </div>

      <div className={styles.heroActionStrip}>
        <div className={styles.heroActionsLeft}>
          {/* Eklendiyse "Spotify'da aç" — senkron toggle'ı yalnız playlist
              zaten Spotify'daysa anlamlı (henüz eklenmemiş moodda senkron
              edecek playlist yok). */}
          {isDone && exportedPlaylistId && (
            <a
              href={`https://open.spotify.com/playlist/${exportedPlaylistId}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.heroActionSecondary}
            >
              <ExternalLink size={15} strokeWidth={1.75} aria-hidden />
              <span className={styles.heroActionSecondaryLabel}>Open in Spotify</span>
            </a>
          )}

          {isDone && exportedPlaylistId && (
            <button
              type="button"
              className={`${styles.moodSyncToggle} ${syncOn ? styles.moodSyncToggleOn : ''}`}
              onClick={toggleWeeklySync}
              disabled={syncBusy}
              aria-pressed={syncOn}
              aria-label={
                syncOn
                  ? 'Weekly sync on — tap to turn off'
                  : 'Weekly sync off — tap to turn on'
              }
            >
              <RefreshCw size={14} aria-hidden />
              <span className={styles.moodSyncToggleLabel}>
                {syncOn ? 'Weekly sync on' : 'Sync weekly'}
              </span>
            </button>
          )}

          {message && (
            <span
              className={addState === 'error' ? styles.moodActionMsgError : styles.moodActionMsg}
              role="status"
            >
              {message}
            </span>
          )}
        </div>

        <div className={styles.heroActionsRight}>
          {/* "Spotify'a ekle" — playlist hero'sunun ikon-only birincil eylem
              alanında, ama metin taşıyan bir pill (mood'a özel içerik). */}
          <button
            type="button"
            className={`${styles.moodAddButton} ${isDone ? styles.moodAddButtonDone : ''}`}
            onClick={addToSpotify}
            disabled={isBusy || isDone || trackCount === 0}
          >
            {isBusy ? (
              <Loader2 size={18} className={styles.moodSpin} aria-hidden />
            ) : isDone ? (
              <Check size={18} aria-hidden />
            ) : (
              <Plus size={18} aria-hidden />
            )}
            {isDone ? 'Added to Spotify' : 'Add to Spotify'}
          </button>
        </div>
      </div>

      <PlaylistActionOverlay
        state={sonuc}
        successLabel="Added to Spotify"
        errorLabel="Couldn’t add to Spotify"
      />
    </header>
  )
}
