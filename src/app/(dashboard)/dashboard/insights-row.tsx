import { getHourlyPattern, getPlatformBreakdown } from '@/lib/analytics/engine'
import { LazyHourlyBarChart, LazyDonutChart } from '@/components/charts/lazy-visible-chart'
import { DiscoverPagesCard } from '@/components/dashboard/discover-pages-card'
import styles from './dashboard.module.css'

interface InsightsRowProps {
  userId: string
}

/**
 * B2.4 (2026-07-19, gece oturumu performans turu): dashboard'un en ağır 2 RPC'si
 * (recap_hourly_pattern, recap_platform_breakdown) ayrı bir async bileşene taşındı
 * — sayfa artık bunları beklemeden üstteki header/stat-bar/recap bölümlerini
 * gösterir, bu bölüm <Suspense> ile ayrıca akar (page.tsx).
 */
export async function InsightsRow({ userId }: InsightsRowProps) {
  const [hourlyPattern, platformBreakdown] = await Promise.all([
    getHourlyPattern(userId, 'alltime'),
    getPlatformBreakdown(userId, 'alltime'),
  ])

  const peakHour = hourlyPattern.length > 0
    ? hourlyPattern.reduce((best, h) => (h.play_count > best.play_count ? h : best), hourlyPattern[0])
    : null
  const peakLabel = peakHour
    ? `${String(peakHour.hour).padStart(2, '0')}:00 – ${String((peakHour.hour + 1) % 24).padStart(2, '0')}:00`
    : '—'

  return (
    <div className={styles.insightRow}>
      <section className={styles.insightCard} aria-label="Dinleme dağılımı saatlik">
        <p className={styles.insightCardEyebrow}>Dinleme Dağılımı</p>
        {hourlyPattern.length > 0 ? (
          <>
            <div className={styles.insightPeakRow}>
              <span className={styles.insightPeakLabel}>Zirve Saat</span>
              <span className={styles.insightPeakValue}>{peakLabel}</span>
              <span className={styles.insightPeakCount}>
                {peakHour?.play_count.toLocaleString('tr-TR')} dinleme
              </span>
            </div>
            <div className={styles.insightChartWrap}>
              <LazyHourlyBarChart data={hourlyPattern} />
            </div>
          </>
        ) : (
          <div className={styles.insightEmpty}>Veri bekleniyor</div>
        )}
      </section>

      {/* 2026-07-27 (Efendim): eski "Dinleme Kronotipin" kartı yandaki "Dinleme
          Dağılımı" bar chart'ıyla AYNI hourlyPattern + zirve saati gösteriyordu
          → çakışma. Yerine iki yeni sayfaya (/gecmis, /mood) götüren keşif kartı.
          Çok platformlu kullanıcıda "Platform Dağılımı" donut'u korunur (o ölü
          alan değil, gerçek dağılım). */}
      {platformBreakdown.length > 1 ? (
        <section className={styles.insightCard} aria-label="Platform dağılımı">
          <p className={styles.insightCardEyebrow}>Platform Dağılımı</p>
          <div className={styles.insightDonutWrap}>
            <LazyDonutChart data={platformBreakdown} />
          </div>
        </section>
      ) : (
        <section className={styles.insightCard} aria-label="Keşfet">
          <p className={styles.insightCardEyebrow}>Keşfet</p>
          <DiscoverPagesCard />
        </section>
      )}
    </div>
  )
}
