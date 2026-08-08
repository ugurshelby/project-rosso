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
  spotify_denied: 'Spotify erişimi reddedildi.',
  spotify_state_mismatch: 'Güvenlik doğrulaması başarısız. Tekrar dene.',
  spotify_token_failed: 'Spotify token alınamadı. Tekrar dene.',
  spotify_config: 'Spotify yapılandırması eksik.',
  spotify_db: 'Bağlantı kaydedilemedi.',
}

const DISCONNECT_ENDPOINTS: Record<SettingsPlatformId, string> = {
  spotify: '/api/spotify/connect',
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('tr-TR', {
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
        setBanner({ type: 'success', message: `${label} başarıyla bağlandı.` })
      } else if (errorCode) {
        const msg = ERROR_MESSAGES[errorCode] ?? 'Bağlantı sırasında bir hata oluştu.'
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
          message: 'Bağlantı kaldırılamadı. Tekrar dene.',
        })
        return
      }
      window.location.reload()
    } catch {
      setBanner({
        type: 'error',
        message: 'Bağlantı hatası — tekrar dene.',
      })
    } finally {
      setBusy(null)
      setConfirmPlatform(null)
    }
  }

  return (
    <div className={styles.wrap}>
      <p className={styles.lockNote}>
        Bağlantıyı kaldırdığında geçmiş dinleme verilerin korunur; yalnızca o
        platformdan güncelleme durur. Bu platforma bağlı özellikler kilitlenir
        (kullanılamaz); yeniden bağlayınca açılır. Son bağlantın da dahil tüm
        bağlantılar kaldırılabilir.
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
            statusText = `Son sync: ${formatLastSync(p.lastSyncedAt)}`
          } else if (p.connected) {
            statusText = 'Bağlı'
          } else {
            statusText = 'Bağlı değil'
          }

          return (
            <div key={p.platform} className={styles.card}>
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
                        onClick={() => setConfirmPlatform(p.platform)}
                        disabled={isBusy}
                        aria-label={`${p.displayName} bağlantısını kaldır`}
                      >
                        Bağlantıyı kaldır
                      </Button>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => handleConnect()}
                        disabled={isBusy}
                        aria-label={`${p.displayName} bağla`}
                      >
                        {isBusy ? (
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
                )}
              </div>

              {confirming && (
                <div
                  className={styles.confirm}
                  role="dialog"
                  aria-modal="true"
                  aria-label={`${p.displayName} bağlantısını kaldırma onayı`}
                >
                  <p className={styles.confirmTitle}>Emin misin?</p>
                  <p className={styles.confirmBody}>
                    Geçmiş verilerin korunur, yalnızca bu platformdan güncelleme
                    durur. Bu platforma bağlı özellikler kilitlenir; yeniden
                    bağlayınca açılır.
                  </p>
                  <div className={styles.confirmActions}>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDisconnect(p.platform)}
                      disabled={isBusy}
                      loading={isBusy}
                    >
                      Evet
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmPlatform(null)}
                      disabled={isBusy}
                    >
                      Hayır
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
