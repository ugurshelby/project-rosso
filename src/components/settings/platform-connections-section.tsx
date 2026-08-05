'use client'

import { useState, useEffect } from 'react'
import { PlatformConnectionCard, type PlatformId } from './platform-connection-card'
import { SpotifyEpostaFormu } from './spotify-eposta-formu'

interface PlatformStatus {
  platform: PlatformId
  displayName: string
  connected: boolean
  subscriptionActive?: boolean
  reAuthRequired?: boolean
  lastSyncedAt?: string | null
}

interface PlatformConnectionsSectionProps {
  platforms: PlatformStatus[]
  connectedPlatform?: string
  errorCode?: string
  /** FAZ 6: Spotify sınırlı beta kabul durumu (null = istek yok). */
  spotifyAccess?: 'pending' | 'approved' | 'active' | 'rejected' | null
  /**
   * B17: `spotify_allowlist_requests.spotify_email` dolu mu?
   * Doluysa e-posta formu gösterilmez — zaten biliyoruz, sormak sürtünme.
   */
  spotifyEmailBiliniyor?: boolean
}

// 2026-07-28 (plan 07): Rosso saf Spotify.
const PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify',
}

const ERROR_MESSAGES: Record<string, string> = {
  spotify_denied: 'Spotify erişimi reddedildi.',
  spotify_state_mismatch: 'Güvenlik doğrulaması başarısız. Tekrar dene.',
  spotify_token_failed: 'Spotify token alınamadı. Tekrar dene.',
  spotify_config: 'Spotify yapılandırması eksik.',
  spotify_db: 'Bağlantı kaydedilemedi.',
}

/**
 * FAZ 6: hata değil, DURUM. Spotify'ın sınırlı beta kotası dolu ya da kullanıcı
 * henüz allowlist'te değil. Kırmızı hata kutusu yanlış olur — bekleyen bir istek
 * var, kullanıcı bir şey yanlış yapmadı.
 */
const INFO_MESSAGES: Record<string, string> = {
  spotify_pending_access:
    'Spotify hesabın henüz Rosso’ya kayıtlı değil. Şu an sınırlı bir beta’dayız — isteğini aldık, onaylanınca sana haber vereceğiz.',
}

const BANNER_TONE: Record<'success' | 'error' | 'info', { base: string; text: string }> = {
  success: { base: 'var(--color-success)', text: 'var(--color-success)' },
  error: { base: 'var(--color-error)', text: 'var(--color-error)' },
  // Bekleme durumu: alarm kırmızısı değil, dikkat tonu. Accent (mor) KULLANILMAZ
  // — mor "durum ve aksiyon" işaretler, bekleme bildirimi değil
  // (dashboard-design.md §3.1). Metin ana renkte kalır ki kontrast güvenli olsun.
  info: { base: 'var(--color-warning)', text: 'var(--color-text-primary)' },
}

/**
 * FAZ 6: bağlantı kurulmuş ama Spotify tarafında erişim henüz açılmamış olabilir.
 * Bu durum kaybolmaz — kullanıcı sayfaya her geldiğinde görmeli, yoksa "neden
 * verim yok?" sorusuyla yalnız kalır.
 */
const ACCESS_NOTES: Record<string, string> = {
  pending:
    'Spotify erişimin sırada. Sınırlı beta’da olduğumuz için hesapları elle onaylıyoruz — onaylandığında verilerin otomatik akmaya başlayacak.',
  approved:
    'Spotify erişimin onaylandı. İlk verilerin birkaç dakika içinde görünmeye başlayacak.',
  rejected:
    'Spotify erişim isteğin şu an karşılanamıyor. Ayrıntı için bizimle iletişime geçebilirsin.',
}

/**
 * Aynı durum iki kez söylenmez (2026-08-01, Efendim'in bug raporu).
 *
 * URL banner'ı (`?error=spotify_pending_access`, OAuth dönüşünde bir kez) ve
 * kalıcı `accessNote` ikisi de "hesabın onay bekliyor" diyordu — ekranda iki
 * uyarı üst üste çıkıyordu. Kalıcı not zaten her ziyarette görünür; geçici
 * banner aynı şeyi tekrarlıyorsa bastırılır.
 */
const BANNER_DUPLICATES_NOTE: Record<string, string[]> = {
  spotify_pending_access: ['pending'],
}

export function PlatformConnectionsSection({
  platforms,
  connectedPlatform,
  errorCode,
  spotifyAccess,
  spotifyEmailBiliniyor = false,
}: PlatformConnectionsSectionProps) {
  const accessNote = spotifyAccess ? ACCESS_NOTES[spotifyAccess] : undefined
  const [connecting, setConnecting] = useState<PlatformId | null>(null)
  const [banner, setBanner] = useState<
    { type: 'success' | 'error' | 'info'; message: string } | null
  >(null)

  useEffect(() => {
    if (!connectedPlatform && !errorCode) return
    const id = requestAnimationFrame(() => {
      if (connectedPlatform) {
        const label = PLATFORM_LABELS[connectedPlatform] ?? connectedPlatform
        // Erişim onaylanmadıysa "başarıyla bağlandı" yanıltıcı: OAuth bitti ama
        // veri akmıyor. Durumu olduğu gibi söyle.
        if (spotifyAccess === 'pending') {
          setBanner({
            type: 'info',
            message: `${label} hesabın bağlandı. Erişim onayı verilince verilerin akmaya başlayacak.`,
          })
          return
        }
        setBanner({ type: 'success', message: `${label} başarıyla bağlandı.` })
      } else if (errorCode && INFO_MESSAGES[errorCode]) {
        // Kalıcı not aynı şeyi söylüyorsa banner'ı gösterme — tek mesaj yeter.
        const duplicates = BANNER_DUPLICATES_NOTE[errorCode] ?? []
        if (spotifyAccess && duplicates.includes(spotifyAccess)) return
        setBanner({ type: 'info', message: INFO_MESSAGES[errorCode] })
      } else if (errorCode) {
        const msg = ERROR_MESSAGES[errorCode] ?? 'Bağlantı sırasında bir hata oluştu.'
        setBanner({ type: 'error', message: msg })
      }
    })
    return () => cancelAnimationFrame(id)
  }, [connectedPlatform, errorCode, spotifyAccess])

  async function handleConnect(platform: PlatformId) {
    setConnecting(platform)
    try {
      window.location.href = '/api/spotify/connect'
    } finally {
      setConnecting(null)
    }
  }

  async function handleDisconnect(platform: PlatformId) {
    setConnecting(platform)
    try {
      await fetch('/api/spotify/connect', { method: 'DELETE' })
      window.location.reload()
    } finally {
      setConnecting(null)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {banner && (
        <div
          role={banner.type === 'info' ? 'status' : 'alert'}
          style={{
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-sm)',
            lineHeight: 1.55,
            background: `color-mix(in srgb, ${BANNER_TONE[banner.type].base} 12%, transparent)`,
            color: BANNER_TONE[banner.type].text,
            border: `1px solid color-mix(in srgb, ${BANNER_TONE[banner.type].base} 30%, transparent)`,
          }}
        >
          {banner.message}
        </div>
      )}

      {accessNote && (
        <div
          role="status"
          style={{
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-sm)',
            lineHeight: 1.55,
            background: 'color-mix(in srgb, var(--color-warning) 10%, transparent)',
            color: 'var(--color-text-primary)',
            border: '1px solid color-mix(in srgb, var(--color-warning) 28%, transparent)',
          }}
        >
          {accessNote}

          {/* B17: sırada bekleyen VE e-postası bilinmeyen kullanıcıdan iste.
              `/v1/me` 403 verdiği için otomatik öğrenemiyoruz; e-posta olmadan
              Efendim hesabı Spotify Dashboard'a ekleyemez ve kullanıcı sırada
              kalır. E-posta zaten varsa form GÖSTERİLMEZ. */}
          {spotifyAccess === 'pending' && !spotifyEmailBiliniyor && <SpotifyEpostaFormu />}
        </div>
      )}
      {platforms.map((p) => (
        <PlatformConnectionCard
          key={p.platform}
          platform={p.platform}
          displayName={p.displayName}
          connected={p.connected}
          awaitingApproval={p.platform === 'spotify' && p.connected && spotifyAccess === 'pending'}
          reAuthRequired={p.reAuthRequired}
          lastSyncedAt={p.lastSyncedAt}
          isConnecting={connecting === p.platform}
          onConnect={() => handleConnect(p.platform)}
          onDisconnect={() => handleDisconnect(p.platform)}
        />
      ))}
    </div>
  )
}
