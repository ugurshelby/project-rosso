'use client'

import { useState } from 'react'
import { CheckCircle, XCircle, AlertCircle, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

export type PlatformId = 'spotify' | 'apple_music' | 'yt_music'

interface PlatformConnectionCardProps {
  platform: PlatformId
  displayName: string
  connected: boolean
  subscriptionActive?: boolean
  reAuthRequired?: boolean
  lastSyncedAt?: string | null
  onConnect: () => void
  onDisconnect: () => void
  isConnecting?: boolean
}

const PLATFORM_COLORS: Record<PlatformId, string> = {
  spotify: '#1DB954',
  apple_music: '#FC3C44',
  yt_music: '#FF0000',
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('tr-TR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function PlatformConnectionCard({
  platform,
  displayName,
  connected,
  subscriptionActive,
  reAuthRequired,
  lastSyncedAt,
  onConnect,
  onDisconnect,
  isConnecting = false,
}: PlatformConnectionCardProps) {
  const color = PLATFORM_COLORS[platform]

  return (
    <div
      style={{
        border: '1px solid var(--color-border)',
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--space-4)',
        background: 'var(--color-surface)',
      }}
    >
      {/* Sol: platform bilgisi */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flex: 1 }}>
        {/* Bağlantı durumu noktası */}
        <span
          aria-hidden
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: connected ? color : 'var(--color-text-muted)',
            flexShrink: 0,
          }}
        />

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>{displayName}</span>

            {connected && !reAuthRequired && (
              <CheckCircle
                size={14}
                aria-label="Bağlı"
                style={{ color }}
              />
            )}

            {reAuthRequired && (
              <Badge tone="error">Yeniden giriş gerekli</Badge>
            )}

            {connected && platform === 'apple_music' && subscriptionActive === false && (
              <Badge tone="neutral">Abonelik yok — kütüphane kapalı</Badge>
            )}
          </div>

          <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', marginTop: 2 }}>
            {connected && lastSyncedAt
              ? `Son sync: ${formatLastSync(lastSyncedAt)}`
              : connected
                ? 'Bağlı'
                : 'Bağlı değil'}
          </p>
        </div>
      </div>

      {/* Sağ: aksiyon */}
      {connected ? (
        <Button
          variant="secondary"
          onClick={onDisconnect}
          disabled={isConnecting}
          aria-label={`${displayName} bağlantısını kes`}
        >
          Kes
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
