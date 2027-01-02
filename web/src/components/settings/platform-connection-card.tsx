'use client'

import { CheckCircle, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/cn'
import { useT } from '@/lib/i18n/provider'
import styles from './platform-connection-card.module.css'

// 2026-07-28 (plan 07): Rosso saf Spotify.
export type PlatformId = 'spotify'

interface PlatformConnectionCardProps {
  platform: PlatformId
  displayName: string
  connected: boolean
  /**
   * OAuth tamamlandı ama Spotify hesabı allowlist'te DEĞİL — veri akmıyor.
   * Bu durumda kart "Bağlı" DEMEZ.
   */
  awaitingApproval?: boolean
  reAuthRequired?: boolean
  lastSyncedAt?: string | null
  onConnect: () => void
  onDisconnect: () => void
  isConnecting?: boolean
}

function formatLastSync(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('en-US', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export function PlatformConnectionCard({
  displayName,
  connected,
  awaitingApproval,
  reAuthRequired,
  lastSyncedAt,
  onConnect,
  onDisconnect,
  isConnecting = false,
}: PlatformConnectionCardProps) {
  const { t } = useT()

  const dotClass = cn(
    styles.dot,
    awaitingApproval ? styles.dotAwaiting : connected && styles.dotConnected,
  )

  return (
    <div className={styles.card}>
      <div className={styles.info}>
        <span aria-hidden className={dotClass} />

        <div className={styles.meta}>
          <div className={styles.titleRow}>
            <span className={styles.title}>{displayName}</span>

            {connected && !reAuthRequired && !awaitingApproval && (
              <CheckCircle
                size={14}
                aria-label={t('settings.platformConnections.connected')}
                className={styles.connectedIcon}
              />
            )}

            {awaitingApproval && (
              <Badge tone="neutral">{t('settings.platformConnections.awaitingApproval')}</Badge>
            )}

            {reAuthRequired && (
              <Badge tone="error">{t('settings.platformConnections.reAuthBadge')}</Badge>
            )}
          </div>

          <p className={styles.desc}>
            {reAuthRequired
              ? t('settings.platformConnections.reAuthDesc')
              : awaitingApproval
                ? t('settings.platformConnections.awaitingApprovalDesc')
                : connected && lastSyncedAt
                  ? t('settings.platformConnections.lastSync', { date: formatLastSync(lastSyncedAt) })
                  : connected
                    ? t('settings.platformConnections.connected')
                    : t('settings.platformConnections.notConnected')}
          </p>
        </div>
      </div>

      {connected && (reAuthRequired || awaitingApproval) ? (
        <button
          type="button"
          className={cn(styles.actionBtn, styles.reconnectBtn)}
          onClick={onConnect}
          disabled={isConnecting}
          aria-busy={isConnecting || undefined}
          aria-label={t('settings.platformConnections.ariaRefresh', { platform: displayName })}
        >
          {isConnecting ? (
            <>
              <Loader2 size={14} className={styles.spinner} aria-hidden />
              {t('settings.platformConnections.connecting')}
            </>
          ) : (
            t('settings.platformConnections.reconnect')
          )}
        </button>
      ) : connected ? (
        <button
          type="button"
          className={cn(styles.actionBtn, styles.disconnectBtn)}
          onClick={onDisconnect}
          disabled={isConnecting}
          aria-busy={isConnecting || undefined}
          aria-label={t('settings.platformConnections.ariaDisconnect', { platform: displayName })}
        >
          {t('settings.platformConnections.disconnect')}
        </button>
      ) : (
        <button
          type="button"
          className={cn(styles.actionBtn, styles.connectBtn)}
          onClick={onConnect}
          disabled={isConnecting}
          aria-busy={isConnecting || undefined}
          aria-label={t('settings.platformConnections.ariaConnect', { platform: displayName })}
        >
          {isConnecting ? (
            <>
              <Loader2 size={14} className={styles.spinner} aria-hidden />
              {t('settings.platformConnections.connecting')}
            </>
          ) : (
            t('settings.platformConnections.connect')
          )}
        </button>
      )}
    </div>
  )
}
