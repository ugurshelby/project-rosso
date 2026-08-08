'use client'

import { useEffect } from 'react'
import { useBanner } from '@/components/ui/toast'
import { formatWaitLabel } from '@/lib/platform/format-wait-label'
import type { DashboardAlert } from '@/lib/platform/dashboard-alerts.types'

function alertMessage(alert: DashboardAlert): { tone: 'warning' | 'info'; message: string; dismissible: boolean } {
  if (alert.kind === 'spotify_cooldown') {
    return {
      tone: 'warning',
      message: `Spotify geçici olarak yavaş — ${formatWaitLabel(alert.remainingSeconds)} sonra tekrar dene.`,
      dismissible: false,
    }
  }

  const message =
    alert.hoursSinceSync >= 24
      ? `Son dinleme güncellemesi ${alert.hoursSinceSync} saatten eski — veriler biraz geride olabilir.`
      : 'Dinleme verisi güncelleniyor — birkaç dakika gecikme olabilir.'

  return { tone: 'info', message, dismissible: true }
}

/** Sunucudan gelen orta-severity uyarıları ToastProvider banner'ına bağlar. */
export function DashboardStatusBanners({ alerts }: { alerts: DashboardAlert[] }) {
  const { banner, dismissBanner } = useBanner()

  useEffect(() => {
    const primary = alerts[0]
    if (!primary) {
      dismissBanner()
      return
    }

    const { tone, message, dismissible } = alertMessage(primary)
    banner(tone, message, { dismissible })
  }, [alerts, banner, dismissBanner])

  return null
}
