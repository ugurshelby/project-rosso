'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import styles from './platform-connections-grid.module.css'

type PlatformId = 'spotify' | 'apple_music' | 'yt_music'

interface PlatformStatus {
  platform: PlatformId
  displayName: string
  connected: boolean
  subscriptionActive?: boolean
  reAuthRequired?: boolean
  lastSyncedAt?: string | null
}

interface PlatformConnectionsGridProps {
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

const PLATFORM_META: Record<PlatformId, {
  color: string
  bgGlow: string
  icon: string
  desc: string
}> = {
  spotify: {
    color: '#1DB954',
    bgGlow: 'rgba(29,185,84,0.08)',
    icon: '♪',
    desc: 'Dinleme geçmişi ve top listeler',
  },
  apple_music: {
    color: '#FC3C44',
    bgGlow: 'rgba(252,60,68,0.08)',
    icon: '♫',
    desc: 'Kütüphane ve playlist senkrozu',
  },
  yt_music: {
    color: '#FF0000',
    bgGlow: 'rgba(255,0,0,0.08)',
    icon: '▶',
    desc: 'YouTube Music dinleme verisi',
  },
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function PlatformCard({
  platform,
  displayName,
  connected,
  subscriptionActive,
  reAuthRequired,
  lastSyncedAt,
  isConnecting,
  onConnect,
  onDisconnect,
}: PlatformStatus & { isConnecting: boolean; onConnect: () => void; onDisconnect: () => void }) {
  const meta = PLATFORM_META[platform]

  return (
    <div
      className={`${styles.card} ${connected ? styles.cardConnected : ''}`}
      style={{
        // Platforma özel marka rengi — veriye bağlı, statik değil; design
        // system'in "hardcoded hex yasak" kuralı statik stiller içindir,
        // bu değer PLATFORM_META'dan (veri) geliyor.
        '--platform-color': meta.color,
        '--platform-color-border': connected ? `${meta.color}40` : undefined,
        '--platform-glow': connected ? meta.bgGlow : undefined,
        '--platform-glow-strong': `${meta.color}30`,
        '--platform-icon-bg': `${meta.color}18`,
        '--platform-icon-border': `${meta.color}30`,
      } as React.CSSProperties}
    >
      {/* Subtle corner glow when connected */}
      {connected && <div aria-hidden="true" className={styles.cardGlow} />}

      {/* Icon + status row */}
      <div className={styles.cardTop}>
        <div className={styles.cardIcon}>{meta.icon}</div>
        <span
          aria-hidden
          className={`${styles.statusDot} ${connected ? styles.statusDotConnected : ''}`}
        />
      </div>

      {/* Name + status */}
      <div className={styles.cardBody}>
        <div className={styles.cardNameRow}>
          <span className={styles.cardName}>{displayName}</span>
          {reAuthRequired && <Badge tone="error">Yeniden giriş</Badge>}
          {connected && platform === 'apple_music' && subscriptionActive === false && (
            <Badge tone="neutral">Abonelik yok</Badge>
          )}
        </div>

        <p className={styles.cardMeta}>
          {connected && lastSyncedAt ? `Sync: ${formatLastSync(lastSyncedAt)}` : meta.desc}
        </p>
      </div>

      {/* Action button */}
      {connected ? (
        <Button
          variant="secondary"
          onClick={onDisconnect}
          disabled={isConnecting}
          aria-label={`${displayName} bağlantısını kes`}
        >
          Bağlantıyı kes
        </Button>
      ) : (
        <Button
          variant="primary"
          onClick={onConnect}
          disabled={isConnecting}
          aria-label={`${displayName} bağla`}
        >
          {isConnecting ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden />
              Bağlanıyor…
            </>
          ) : (
            'Bağlan'
          )}
        </Button>
      )}
    </div>
  )
}

interface DeviceAuthState {
  userCode: string
  verificationUrl: string
  deviceCode: string
  interval: number
  status: 'waiting' | 'success' | 'error'
  errorMessage?: string
}

export function PlatformConnectionsGrid({
  platforms,
  connectedPlatform,
  errorCode,
}: PlatformConnectionsGridProps) {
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
    <div className={styles.wrap}>
      {banner && (
        <div
          role="alert"
          className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : styles.bannerError}`}
        >
          {banner.message}
        </div>
      )}

      {/* 3 cards side-by-side */}
      <div className={styles.grid}>
        {platforms.map((p) => (
          <PlatformCard
            key={p.platform}
            {...p}
            isConnecting={connecting === p.platform}
            onConnect={() => handleConnect(p.platform)}
            onDisconnect={() => handleDisconnect(p.platform)}
          />
        ))}
      </div>

      {deviceAuth && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="YouTube Music bağlantı kodu"
          className={styles.deviceDialog}
        >
          {deviceAuth.status === 'error' ? (
            <>
              <p className={styles.deviceDialogTitle}>Bağlantı başarısız</p>
              <p className={styles.deviceDialogBody}>
                {deviceAuth.errorMessage ?? 'Bilinmeyen bir hata oluştu.'}
              </p>
              <div>
                <Button variant="ghost" size="sm" onClick={() => setDeviceAuth(null)}>
                  Kapat
                </Button>
              </div>
            </>
          ) : (
            <>
              <p className={styles.deviceDialogTitle}>YouTube Music&apos;e bağlan</p>
              <p className={styles.deviceDialogBody}>
                <a href={deviceAuth.verificationUrl} target="_blank" rel="noreferrer">
                  {deviceAuth.verificationUrl}
                </a>{' '}
                adresine gidip şu kodu gir: <strong>{deviceAuth.userCode}</strong>
              </p>
              <div className={styles.deviceDialogWaiting}>
                <Loader2 size={14} className="animate-spin" aria-hidden />
                <span className={styles.deviceDialogWaitingText}>
                  Onay bekleniyor…
                </span>
                <Button variant="ghost" size="sm" onClick={() => setDeviceAuth(null)}>
                  İptal
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
