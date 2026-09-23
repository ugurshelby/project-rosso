'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import styles from './settings-platform-connections.module.css'

// 2026-07-28 (plan 07): Rosso saf Spotify. Tip tek platforma indi.
export type SettingsPlatformId = 'spotify'

export interface SettingsPlatformStatus {
  platform: SettingsPlatformId
  displayName: string
  connected: boolean
  subscriptionActive?: boolean
  reAuthRequired?: boolean
  lastSyncedAt?: string | null
}

interface SettingsPlatformConnectionsProps {
  platforms: SettingsPlatformStatus[]
  connectedPlatform?: string
  errorCode?: string
}

const PLATFORM_LABELS: Record<string, string> = {
  spotify: 'Spotify',
}

const PLATFORM_COLORS: Record<SettingsPlatformId, string> = {
  spotify: '#1DB954',
}

const ERROR_MESSAGES: Record<string, string> = {
  spotify_denied: 'Spotify access was denied.',
  spotify_state_mismatch: 'Security check failed. Try again.',
  spotify_token_failed: 'Couldn’t get a Spotify token. Try again.',
  spotify_config: 'Spotify configuration is missing.',
  spotify_db: 'Connection couldn’t be saved.',
  // BYOC (2026-09-23): en olası sebep kullanıcının kendi Spotify app'ine
  // Rosso'nun redirect URI'sini eklememiş olması — bkz. callback/route.ts.
  spotify_byoc_redirect_uri:
    'Spotify rejected the connection. Check that your own Spotify app’s Redirect URIs include exactly this address, then try again.',
}

const DISCONNECT_ENDPOINTS: Record<SettingsPlatformId, string> = {
  spotify: '/api/spotify/connect',
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('en-US', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function SettingsPlatformConnections({
  platforms,
  connectedPlatform,
  errorCode,
}: SettingsPlatformConnectionsProps) {
  const [busy, setBusy] = useState<SettingsPlatformId | null>(null)
  const [confirmPlatform, setConfirmPlatform] = useState<SettingsPlatformId | null>(null)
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

  async function handleConnect() {
    setBusy('spotify')
    try {
      window.location.href = '/api/spotify/connect'
    } finally {
      setBusy(null)
    }
  }

  async function handleDisconnect(platform: SettingsPlatformId) {
    setBusy(platform)
    setBanner(null)
    try {
      const res = await fetch(DISCONNECT_ENDPOINTS[platform], { method: 'DELETE' })
      if (!res.ok) {
        setBanner({
          type: 'error',
          message: 'Connection couldn’t be removed. Try again.',
        })
        return
      }
      window.location.reload()
    } catch {
      setBanner({
        type: 'error',
        message: 'Connection error — try again.',
      })
    } finally {
      setBusy(null)
      setConfirmPlatform(null)
    }
  }

  return (
    <div className={styles.wrap}>
      <p className={styles.lockNote}>
        Removing a connection keeps your past listening data; only updates from
        that platform stop. Features tied to that platform lock until you
        reconnect. Every connection can be removed, including your last one.
      </p>

      {banner && (
        <div
          role="alert"
          className={`${styles.banner} ${banner.type === 'success' ? styles.bannerSuccess : styles.bannerError}`}
        >
          {banner.message}
        </div>
      )}

      <div className={styles.list}>
        {platforms.map((p) => {
          const color = PLATFORM_COLORS[p.platform]
          const confirming = confirmPlatform === p.platform
          const isBusy = busy === p.platform

          let statusText: string
          if (p.connected && p.lastSyncedAt) {
            statusText = `Last sync: ${formatLastSync(p.lastSyncedAt)}`
          } else if (p.connected) {
            statusText = 'Connected'
          } else {
            statusText = 'Not connected'
          }

          return (
            <div
              key={p.platform}
              className={[styles.card, p.connected ? styles.cardConnected : ''].filter(Boolean).join(' ')}
              style={p.connected ? ({ ['--platform-color']: color } as Record<string, string>) : undefined}
            >
              <div className={styles.cardRow}>
                <div className={styles.info}>
                  <span
                    aria-hidden
                    className={`${styles.dot} ${p.connected ? '' : styles.dotIdle}`}
                    style={p.connected ? { background: color } : undefined}
                  />
                  <div className={styles.meta}>
                    <div className={styles.nameRow}>
                      <span className={styles.name}>{p.displayName}</span>
                    </div>
                    <p className={styles.status}>{statusText}</p>
                  </div>
                </div>

                {!confirming && (
                  <div className={styles.actions}>
                    {p.connected ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        className={styles.removeBtn}
                        onClick={() => setConfirmPlatform(p.platform)}
                        disabled={isBusy}
                        aria-label={`Remove ${p.displayName} connection`}
                      >
                        Remove connection
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleConnect()}
                        disabled={isBusy}
                        aria-label={`Connect ${p.displayName}`}
                      >
                        {isBusy ? (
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
                )}
              </div>

              {confirming && (
                <div
                  className={styles.confirm}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`Confirm removing ${p.displayName} connection`}
                >
                  <p className={styles.confirmTitle}>Are you sure?</p>
                  <p className={styles.confirmBody}>
                    Past data is kept; only updates from this platform stop.
                    Features tied to it lock until you reconnect.
                  </p>
                  <div className={styles.confirmActions}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDisconnect(p.platform)}
                      disabled={isBusy}
                      loading={isBusy}
                    >
                      Yes
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmPlatform(null)}
                      disabled={isBusy}
                    >
                      No
                    </Button>
                  </div>
                </div>
              )}

            </div>
          )
        })}
      </div>
    </div>
  )
}
