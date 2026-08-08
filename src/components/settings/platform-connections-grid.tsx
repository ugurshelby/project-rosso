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
  spotify_denied: 'Spotify erişimi reddedildi.',
  spotify_state_mismatch: 'Güvenlik doğrulaması başarısız. Tekrar dene.',
  spotify_token_failed: 'Spotify token alınamadı. Tekrar dene.',
  spotify_config: 'Spotify yapılandırması eksik.',
  spotify_db: 'Bağlantı kaydedilemedi.',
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
    desc: 'Dinleme geçmişi ve top listeler',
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
          {reAuthRequired && <Badge tone="error">Yeniden giriş</Badge>}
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
