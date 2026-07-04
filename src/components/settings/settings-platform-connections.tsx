'use client'

import { useState, useEffect } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import styles from './settings-platform-connections.module.css'

export type SettingsPlatformId = 'spotify' | 'apple_music' | 'yt_music'

export interface SettingsPlatformStatus {
  platform: SettingsPlatformId
  displayName: string
  connected: boolean
  subscriptionActive?: boolean
  /** Apple only: is_active=false + apple_reauth_required=true */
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
  yt_music: 'YouTube Music',
  apple_music: 'Apple Music',
}

const PLATFORM_COLORS: Record<SettingsPlatformId, string> = {
  spotify: '#1DB954',
  apple_music: '#FC3C44',
  yt_music: '#FF0000',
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

const DISCONNECT_ENDPOINTS: Record<SettingsPlatformId, string> = {
  apple_music: '/api/apple-music/connect',
  spotify: '/api/spotify/connect',
  yt_music: '/api/yt-music/connect',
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

function isBroken(p: SettingsPlatformStatus): boolean {
  return p.platform === 'apple_music' && Boolean(p.reAuthRequired)
}

interface DeviceAuthState {
  userCode: string
  verificationUrl: string
  deviceCode: string
  interval: number
  status: 'waiting' | 'success' | 'error'
  errorMessage?: string
}

export function SettingsPlatformConnections({
  platforms,
  connectedPlatform,
  errorCode,
}: SettingsPlatformConnectionsProps) {
  const [busy, setBusy] = useState<SettingsPlatformId | null>(null)
  const [confirmPlatform, setConfirmPlatform] = useState<SettingsPlatformId | null>(null)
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

  async function handleConnect(platform: SettingsPlatformId) {
    setBusy(platform)
    try {
      if (platform === 'apple_music') {
        // MusicKit JS — client-side trigger (mevcut akışla aynı)
        alert('Apple Music bağlantısı: MusicKit JS entegrasyonu Faz 5 tamamlanmış kısmında kurulacak.')
      } else if (platform === 'spotify') {
        window.location.href = '/api/spotify/connect'
      } else if (platform === 'yt_music') {
        await startYtDeviceAuth()
      }
    } finally {
      setBusy(null)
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
        // 'pending' → sessizce beklemeye devam
      } catch {
        setDeviceAuth((prev) =>
          prev ? { ...prev, status: 'error', errorMessage: 'Bağlantı hatası' } : prev,
        )
      }
    }, deviceAuth.interval * 1000)

    return () => clearInterval(timer)
  }, [deviceAuth])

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
          const broken = isBroken(p)
          const color = PLATFORM_COLORS[p.platform]
          const confirming = confirmPlatform === p.platform
          const isBusy = busy === p.platform

          let statusText: string
          if (broken) {
            statusText = 'Bozuk bağlantı — yeniden giriş gerekli'
          } else if (p.connected && p.lastSyncedAt) {
            statusText = `Son sync: ${formatLastSync(p.lastSyncedAt)}`
          } else if (p.connected) {
            statusText = 'Bağlı'
          } else {
            statusText = 'Bağlı değil'
          }

          return (
            <div
              key={p.platform}
              className={`${styles.card} ${broken ? styles.cardBroken : ''}`}
            >
              <div className={styles.cardRow}>
                <div className={styles.info}>
                  <span
                    aria-hidden
                    className={`${styles.dot} ${
                      broken ? styles.dotBroken : p.connected ? '' : styles.dotIdle
                    }`}
                    style={!broken && p.connected ? { background: color } : undefined}
                  />
                  <div className={styles.meta}>
                    <div className={styles.nameRow}>
                      <span className={styles.name}>{p.displayName}</span>
                      {broken && <Badge tone="error">Yeniden giriş gerekli</Badge>}
                      {p.connected &&
                        p.platform === 'apple_music' &&
                        p.subscriptionActive === false && (
                          <Badge tone="neutral">Abonelik yok</Badge>
                        )}
                    </div>
                    <p className={styles.status}>{statusText}</p>
                  </div>
                </div>

                {!confirming && (
                  <div className={styles.actions}>
                    {broken ? (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleConnect(p.platform)}
                          disabled={isBusy}
                          aria-label={`${p.displayName} yeniden giriş`}
                        >
                          {isBusy ? (
                            <>
                              <Loader2 size={14} className="animate-spin" aria-hidden />
                              Bekleniyor…
                            </>
                          ) : (
                            'Yeniden giriş'
                          )}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setConfirmPlatform(p.platform)}
                          disabled={isBusy}
                          aria-label={`${p.displayName} bağlantısını kaldır`}
                        >
                          Bağlantıyı kaldır
                        </Button>
                      </>
                    ) : p.connected ? (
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
                        onClick={() => handleConnect(p.platform)}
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

              {p.platform === 'yt_music' && deviceAuth && (
                <div
                  className={styles.confirm}
                  role="dialog"
                  aria-modal="true"
                  aria-label="YouTube Music bağlantı kodu"
                >
                  {deviceAuth.status === 'error' ? (
                    <>
                      <p className={styles.confirmTitle}>Bağlantı başarısız</p>
                      <p className={styles.confirmBody}>
                        {deviceAuth.errorMessage ?? 'Bilinmeyen bir hata oluştu.'}
                      </p>
                      <div className={styles.confirmActions}>
                        <Button variant="ghost" size="sm" onClick={() => setDeviceAuth(null)}>
                          Kapat
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className={styles.confirmTitle}>YouTube Music&apos;e bağlan</p>
                      <p className={styles.confirmBody}>
                        <a href={deviceAuth.verificationUrl} target="_blank" rel="noreferrer">
                          {deviceAuth.verificationUrl}
                        </a>{' '}
                        adresine gidip şu kodu gir: <strong>{deviceAuth.userCode}</strong>
                      </p>
                      <div className={styles.confirmActions}>
                        <Loader2 size={14} className="animate-spin" aria-hidden />
                        <span className={styles.status}>Onay bekleniyor…</span>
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
        })}
      </div>
    </div>
  )
}
