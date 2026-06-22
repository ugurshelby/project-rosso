'use client'

import { useState } from 'react'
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
}

export function PlatformConnectionsSection({ platforms }: PlatformConnectionsSectionProps) {
  const [connecting, setConnecting] = useState<PlatformId | null>(null)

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
