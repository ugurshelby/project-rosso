'use client'

import { useState, useEffect } from 'react'
import { PlatformConnectionCard, type PlatformId } from './platform-connection-card'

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
}

const PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify',
  yt_music: 'YouTube Music',
  apple_music: 'Apple Music',
}

const ERROR_MESSAGES: Record<string, string> = {
  spotify_denied: 'Spotify erişimi reddedildi.',
  spotify_state_mismatch: 'Güvenlik doğrulaması başarısız. Tekrar dene.',
  spotify_token_failed: 'Spotify token alınamadı. Tekrar dene.',
  spotify_config: 'Spotify yapılandırması eksik.',
  spotify_db: 'Bağlantı kaydedilemedi.',
  yt_denied: 'YouTube erişimi reddedildi.',
  yt_state_mismatch: 'Güvenlik doğrulaması başarısız. Tekrar dene.',
  yt_token_failed: 'YouTube token alınamadı. Tekrar dene.',
  yt_config: 'YouTube yapılandırması eksik.',
  yt_db: 'Bağlantı kaydedilemedi.',
}

export function PlatformConnectionsSection({
  platforms,
  connectedPlatform,
  errorCode,
}: PlatformConnectionsSectionProps) {
  const [connecting, setConnecting] = useState<PlatformId | null>(null)
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  useEffect(() => {
    if (!connectedPlatform && !errorCode) return
    const id = requestAnimationFrame(() => {
      if (connectedPlatform) {
        const label = PLATFORM_LABELS[connectedPlatform] ?? connectedPlatform
        setBanner({ type: 'success', message: `${label} başarıyla bağlandı.` })
      } else if (errorCode) {
        const msg = ERROR_MESSAGES[errorCode] ?? 'Bağlantı sırasında bir hata oluştu.'
        setBanner({ type: 'error', message: msg })
      }
    })
    return () => cancelAnimationFrame(id)
  }, [connectedPlatform, errorCode])

  async function handleConnect(platform: PlatformId) {
    setConnecting(platform)
    try {
      if (platform === 'apple_music') {
        // MusicKit JS — client-side trigger
        alert('Apple Music bağlantısı: MusicKit JS entegrasyonu Faz 5 tamamlanmış kısmında kurulacak.')
      } else if (platform === 'spotify') {
        window.location.href = '/api/spotify/connect'
      } else if (platform === 'yt_music') {
        window.location.href = '/api/yt-music/connect'
      }
    } finally {
      setConnecting(null)
    }
  }

  async function handleDisconnect(platform: PlatformId) {
    setConnecting(platform)
    try {
      const endpoints: Record<PlatformId, string> = {
        apple_music: '/api/apple-music/connect',
        spotify: '/api/spotify/connect',
        yt_music: '/api/yt-music/connect',
      }
      await fetch(endpoints[platform], { method: 'DELETE' })
      window.location.reload()
    } finally {
      setConnecting(null)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {banner && (
        <div
          role="alert"
          style={{
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--text-sm)',
            background: banner.type === 'success'
              ? 'color-mix(in srgb, var(--color-success, #22c55e) 12%, transparent)'
              : 'color-mix(in srgb, var(--color-error, #ef4444) 12%, transparent)',
            color: banner.type === 'success'
              ? 'var(--color-success, #16a34a)'
              : 'var(--color-error, #dc2626)',
            border: `1px solid ${banner.type === 'success'
              ? 'color-mix(in srgb, var(--color-success, #22c55e) 30%, transparent)'
              : 'color-mix(in srgb, var(--color-error, #ef4444) 30%, transparent)'}`,
          }}
        >
          {banner.message}
        </div>
      )}
      {platforms.map((p) => (
        <PlatformConnectionCard
          key={p.platform}
          platform={p.platform}
          displayName={p.displayName}
          connected={p.connected}
          subscriptionActive={p.subscriptionActive}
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
