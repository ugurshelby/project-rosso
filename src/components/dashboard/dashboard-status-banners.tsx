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

  /*
   * Spotify ile GİRDİ ama veri iznini vermedi.
   *
   * Metin özellikle "yine Spotify'a bağlan" DEMİYOR — kullanıcı zaten
   * Spotify'la girdiğini biliyor; öyle bir cümle çelişki gibi okunur ve
   * ürünün bir şeyi unuttuğunu düşündürür. Onun yerine NEDEN bir adım
   * daha gerektiğini söylüyor ve karşılığında ne alacağını sayıyor:
   * dinleme geçmişi, çalma listeleri, beğeniler.
   *
   * Ton `info` — bu bir hata değil, akışın doğal ikinci adımı.
   * Kapatılabilir: kullanıcı Rosso'yu önce gezmek isteyebilir.
   */
  if (alert.kind === 'spotify_veri_izni_gerekli') {
    return {
      tone: 'info',
      message:
        'Spotify ile giriş yaptın. Müziğini okuyabilmemiz için bir izin daha ' +
        'gerekiyor — dinleme geçmişin, çalma listelerin ve beğenilerin için.',
      dismissible: true,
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
