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

interface DeviceAuthState {
  userCode: string
  verificationUrl: string
  deviceCode: string
  interval: number
  status: 'waiting' | 'success' | 'error'
  errorMessage?: string
}

export function PlatformConnectionsSection({
  platforms,
  connectedPlatform,
  errorCode,
}: PlatformConnectionsSectionProps) {
  const [connecting, setConnecting] = useState<PlatformId | null>(null)
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; message: string } | null>(null)
  const [deviceAuth, setDeviceAuth] = useState<DeviceAuthState | null>(null)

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
        await startYtDeviceAuth()
      }
    } finally {
      setConnecting(null)
    }
  }

  async function startYtDeviceAuth() {
    const res = await fetch('/api/yt-music/device/start', { method: 'POST' })
    if (!res.ok) {
      setBanner({ type: 'error', message: 'YouTube Music bağlantısı başlatılamadı. Tekrar dene.' })
      return
    }
    const data = (await res.json()) as {
      device_code: string
      user_code: string
      verification_url: string
      interval: number
    }
    setDeviceAuth({
      userCode: data.user_code,
      verificationUrl: data.verification_url,
      deviceCode: data.device_code,
      interval: data.interval,
      status: 'waiting',
    })
  }

  useEffect(() => {
    if (!deviceAuth || deviceAuth.status !== 'waiting') return

    const timer = setInterval(async () => {
      try {
        const res = await fetch('/api/yt-music/device/poll', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ device_code: deviceAuth.deviceCode }),
        })
        const data = (await res.json()) as { status: 'success' | 'pending' | 'error'; error?: string }

        if (data.status === 'success') {
          setDeviceAuth((prev) => (prev ? { ...prev, status: 'success' } : prev))
          window.location.reload()
        } else if (data.status === 'error') {
          setDeviceAuth((prev) =>
            prev ? { ...prev, status: 'error', errorMessage: data.error } : prev,
          )
        }
      } catch {
        setDeviceAuth((prev) =>
          prev ? { ...prev, status: 'error', errorMessage: 'Bağlantı hatası' } : prev,
        )
      }
    }, deviceAuth.interval * 1000)

    return () => clearInterval(timer)
  }, [deviceAuth])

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

      {deviceAuth && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="YouTube Music bağlantı kodu"
          style={{
            padding: 'var(--space-4) var(--space-5)',
            borderRadius: 'var(--radius-lg)',
            border: '1px solid var(--color-border)',
            background: 'var(--color-bg-elevated)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-3)',
          }}
        >
          {deviceAuth.status === 'error' ? (
            <>
              <p style={{ fontWeight: 600, margin: 0 }}>Bağlantı başarısız</p>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
                {deviceAuth.errorMessage ?? 'Bilinmeyen bir hata oluştu.'}
              </p>
              <button type="button" onClick={() => setDeviceAuth(null)}>
                Kapat
              </button>
            </>
          ) : (
            <>
              <p style={{ fontWeight: 600, margin: 0 }}>YouTube Music&apos;e bağlan</p>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', margin: 0 }}>
                <a href={deviceAuth.verificationUrl} target="_blank" rel="noreferrer">
                  {deviceAuth.verificationUrl}
                </a>{' '}
                adresine gidip şu kodu gir: <strong>{deviceAuth.userCode}</strong>
              </p>
              <button type="button" onClick={() => setDeviceAuth(null)}>
                İptal
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
