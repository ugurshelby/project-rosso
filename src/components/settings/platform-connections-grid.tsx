'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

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
      style={{
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-4)',
        padding: 'var(--space-6)',
        border: `1px solid ${connected ? `${meta.color}40` : 'var(--color-border)'}`,
        borderRadius: 'var(--radius-lg)',
        background: connected
          ? `linear-gradient(135deg, ${meta.bgGlow} 0%, var(--color-bg-elevated) 60%)`
          : 'var(--color-bg-elevated)',
        transition: 'border-color 300ms ease, background 300ms ease',
        flex: 1,
        minWidth: 0,
      }}
    >
      {/* Subtle corner glow when connected */}
      {connected && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: -24,
            right: -24,
            width: 80,
            height: 80,
            borderRadius: '50%',
            background: `radial-gradient(circle, ${meta.color}30, transparent 70%)`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Icon + status row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
        <div style={{
          width: 40,
          height: 40,
          borderRadius: 'var(--radius-md)',
          background: `${meta.color}18`,
          border: `1px solid ${meta.color}30`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 18,
          color: meta.color,
          flexShrink: 0,
        }}>
          {meta.icon}
        </div>

        {/* Connection status dot */}
        <span
          aria-hidden
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: connected ? meta.color : 'var(--color-border-strong)',
            boxShadow: connected ? `0 0 8px ${meta.color}80` : 'none',
            flexShrink: 0,
            transition: 'background 300ms ease, box-shadow 300ms ease',
          }}
        />
      </div>

      {/* Name + status */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          <span style={{
            fontWeight: 700,
            fontSize: 'var(--text-base)',
            color: 'var(--color-text-primary)',
            letterSpacing: 'var(--tracking-tight)',
          }}>
            {displayName}
          </span>
          {reAuthRequired && <Badge tone="error">Yeniden giriş</Badge>}
          {connected && platform === 'apple_music' && subscriptionActive === false && (
            <Badge tone="neutral">Abonelik yok</Badge>
          )}
        </div>

        <p style={{
          fontSize: 'var(--text-xs)',
          color: 'var(--color-text-tertiary)',
          fontFamily: 'var(--font-geist-mono, monospace)',
          letterSpacing: '0.04em',
          margin: 0,
        }}>
          {connected && lastSyncedAt
            ? `Sync: ${formatLastSync(lastSyncedAt)}`
            : connected
              ? meta.desc
              : meta.desc}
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

export function PlatformConnectionsGrid({
  platforms,
  connectedPlatform,
  errorCode,
}: PlatformConnectionsGridProps) {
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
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

      {/* 3 cards side-by-side */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: 'var(--space-4)',
      }}
        className="platform-grid"
      >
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

      <style>{`
        @media (max-width: 640px) {
          .platform-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (min-width: 641px) and (max-width: 900px) {
          .platform-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </div>
  )
}
