'use client'

import { useState } from 'react'
import { Plus, Check, Loader2, ExternalLink, RefreshCw } from 'lucide-react'
import type { MoodKey } from '@/lib/analytics/mood'
import { moodExportDamgala, moodHaftalikSenkronAyarla } from '@/app/(dashboard)/playlists/mood/[key]/actions'
import { MoodCover } from './mood-cover'
import styles from './mood.module.css'

interface MoodHeroProps {
  moodKey: MoodKey
  title: string
  tagline: string
  /** Mood atmosfer rengi (--mood-tint). Hero'yu kendi renginde yıkar. */
  tint: string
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
 * Mood detay hero — sinematik vitrin. Playlist detay hero'suyla aynı ROL
 * (kapak + başlık + eylem) ama mood'un kendi cazibesi: ÜRETİLMİŞ SVG kapak +
 * mood renginden beslenen atmosfer. "Spotify'a ekle" gerçek bir pill buton
 * (eski hata: 48px yuvarlak ikon dairesine metin sıkışıp "potify ekle" olmuştu).
 */
export function MoodHero({
  moodKey,
  title,
  tagline,
  tint,
  trackCount,
  exportedAt = null,
  exportedPlaylistId = null,
  weeklySyncEnabled = false,
}: MoodHeroProps) {
  // Başlangıç durumu SUNUCUDAN gelir — sayfa yenilenince kaybolmaz (0255).
  const [addState, setAddState] = useState<AddState>(exportedAt ? 'done' : 'idle')
  const [message, setMessage] = useState<string | null>(null)
  const [syncOn, setSyncOn] = useState(weeklySyncEnabled)
  const [syncBusy, setSyncBusy] = useState(false)

  async function toggleWeeklySync() {
    const next = !syncOn
    setSyncBusy(true)
    setSyncOn(next) // iyimser güncelleme — düşük riskli işlem (loading-states §3)
    const res = await moodHaftalikSenkronAyarla(moodKey, next)
    if (!res.ok) {
      setSyncOn(!next) // geri al
      setMessage(res.hata || 'Senkron ayarı kaydedilemedi.')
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
      if (!res.ok) throw new Error(data.error ?? 'Oluşturulamadı')
      const added = data.result?.outcomes?.[0]?.trackCount ?? 0
      setAddState('done')
      setMessage(`${added} şarkı Spotify'a eklendi.`)

      /* Damga AKTARIMDAN SONRA atılır — sıra önemli. Önce damgalayıp
         sonra Spotify çağrısı yapsaydık, çağrı patladığında kullanıcı
         "eklendi" görür ama aslında eklenmemiş olurdu. */
      const yeniId = data.result?.outcomes?.[0]?.playlistId as string | undefined
      void moodExportDamgala(moodKey, yeniId)
    } catch (err) {
      setAddState('error')
      setMessage(err instanceof Error ? err.message : 'Bir hata oluştu.')
    }
  }

  const isDone = addState === 'done'
  const isBusy = addState === 'loading'

  return (
    <header
      className={styles.hero}
      style={{ ['--mood-tint' as string]: tint }}
    >
      <div className={styles.heroCover}>
        <MoodCover moodKey={moodKey} size={240} priority />
      </div>

      <div className={styles.heroBody}>
        <p className={styles.heroEyebrow}>ROSSO · AN</p>
        <h1 className={styles.heroTitle}>{title}</h1>
        <p className={styles.heroTagline}>{tagline}</p>
        <p className={styles.heroCount}>{trackCount} şarkı · senin verinden</p>

        <div className={styles.actionStrip}>
          <button
            type="button"
            className={`${styles.addButton} ${isDone ? styles.addButtonDone : ''}`}
            onClick={addToSpotify}
            disabled={isBusy || isDone || trackCount === 0}
          >
            {isBusy ? (
              <Loader2 size={18} className={styles.spin} aria-hidden />
            ) : isDone ? (
              <Check size={18} aria-hidden />
            ) : (
              <Plus size={18} aria-hidden />
            )}
            {isDone ? 'Spotify’a eklendi' : 'Spotify’a ekle'}
          </button>

          {/* Eklendiyse tekrar ekleme YOK — Efendim: "CTA kaybolsun veya
              'Spotify'da aç' / 'Eklendi ✓' pasif durum". Düğme zaten
              `disabled`; yanına açma bağlantısı geliyor. */}
          {isDone && exportedPlaylistId && (
            <a
              className={styles.openLink}
              href={`https://open.spotify.com/playlist/${exportedPlaylistId}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={15} aria-hidden />
              Spotify’da aç
            </a>
          )}

          {/* Senkron seçeneği YALNIZ playlist Spotify'a eklendiyse anlamlı —
              henüz eklenmemiş bir mood'da senkron edecek playlist yok. */}
          {isDone && exportedPlaylistId && (
            <button
              type="button"
              className={`${styles.syncToggle} ${syncOn ? styles.syncToggleOn : ''}`}
              onClick={toggleWeeklySync}
              disabled={syncBusy}
              aria-pressed={syncOn}
              aria-label={
                syncOn
                  ? 'Haftalık senkron açık — kapatmak için tıkla'
                  : 'Haftalık senkron kapalı — açmak için tıkla'
              }
            >
              <RefreshCw size={14} aria-hidden />
              {syncOn ? 'Haftalık senkron açık' : 'Haftalık senkron et'}
            </button>
          )}
          {message && (
            <span
              className={addState === 'error' ? styles.actionMsgError : styles.actionMsg}
              role="status"
            >
              {message}
            </span>
          )}
        </div>
      </div>
    </header>
  )
}
