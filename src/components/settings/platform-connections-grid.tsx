'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import styles from './platform-connections-grid.module.css'

// 2026-07-28 (plan 07): Rosso saf Spotify.
type PlatformId = 'spotify'

interface PlatformStatus {
  platform: PlatformId
  displayName: string
  connected: boolean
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
}

const ERROR_MESSAGES: Record<string, string> = {
  spotify_denied: 'Spotify access was denied.',
  spotify_state_mismatch: 'Security check failed. Try again.',
  spotify_token_failed: 'Couldn’t get a Spotify token. Try again.',
  spotify_config: 'Spotify configuration is missing.',
  spotify_db: 'Connection couldn’t be saved.',
  // BYOC (2026-09-23): BYOC akışının OAuth dönüşü artık `/data`'ya geliyor.
  spotify_byoc_redirect_uri:
    'Spotify rejected the connection. Check that your own Spotify app’s Redirect URIs include exactly the address shown below, then try again.',
  spotify_pending_access: 'Spotify connected, but access is still pending.',
}

const PLATFORM_META: Record<PlatformId, {
  /** Ham marka rengi. Karıştırma/alfa kararları CSS'te (`color-mix`) — burada
      türetilmiş varyant tutulmaz (E-FAZ 2, 2026-08-02: `bgGlow` kaldırıldı). */
  color: string
  icon: string
  desc: string
}> = {
  spotify: {
    color: '#1DB954',
    icon: '♪',
    desc: 'Listening history and top lists',
  },
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('en-US', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

function PlatformCard({
  platform,
  displayName,
  connected,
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
        //
        // E-FAZ 2 (2026-08-02): türetilmiş `${color}40` gibi alfa-ekli
        // değişkenler kaldırıldı — CSS artık `color-mix` ile aynı işi tek
        // kaynaktan yapıyor. Buradan yalnız HAM renk geçer; karıştırma
        // kararı stil dosyasında kalır.
        '--platform-color': meta.color,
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
          {reAuthRequired && <Badge tone="error">Sign in again</Badge>}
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
          aria-label={`Disconnect ${displayName}`}
        >
          Disconnect
        </Button>
      ) : (
        <Button
          variant="primary"
          onClick={onConnect}
          disabled={isConnecting}
          aria-label={`Connect ${displayName}`}
        >
          {isConnecting ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden />
              Connecting…
            </>
          ) : (
            'Connect'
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
        setBanner({ type: 'success', message: `${label} connected.` })
      } else if (errorCode) {
        const msg = ERROR_MESSAGES[errorCode] ?? 'Something went wrong while connecting.'
        setBanner({ type: 'error', message: msg })
      }
    })
    return () => cancelAnimationFrame(id)
  }, [connectedPlatform, errorCode])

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
    <div className={styles.wrap}>
      {banner && (
        <div
          role="alert"
          className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : styles.bannerError}`}
        >
          {banner.message}
        </div>
      )}

      {/* Kart sayisi kadar kolon (auto-fit) — bos hucre yok. */}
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
    </div>
  )
}
