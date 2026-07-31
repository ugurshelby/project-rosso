import { getPatternPackage } from '@/lib/analytics/engine'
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
 *
 * 2026-07-31 (Aşama 3 · paket #3): iki RPC yerine TEK paket okuması
 * (`user_pattern_pkg`, migration 0163). 126 + 61 ms → 0,016 ms (buffer 4617 → 2).
 * Bu, yukarıdaki <Suspense> bloğunu pratikte boşaltıyor.
 *
 * ⚠ Paket yoksa CANLI HESABA DÜŞMEZ — "hazırlanıyor" gösterir (§12.4-A
 * bağlayıcı kuralı). Eski yolu yedek bırakmak 187 ms'yi EN KÖTÜ ANDA
 * (ilk ziyaret) geri getirirdi.
 */
export async function InsightsRow({ userId }: InsightsRowProps) {
  const pkg = await getPatternPackage(userId)

  // Paket yok → gece cron'u üretecek. Kartların iskeleti korunur ki sayfa
  // düzeni zıplamasın; içerik yerine durum metni gösterilir.
  if (!pkg) {
    return (
      <>
        <div className={styles.insightRow}>
          <section className={styles.insightCard} aria-label="Dinleme dağılımı saatlik">
            <p className={styles.insightCardEyebrow}>Dinleme Dağılımı</p>
            <div className={styles.insightEmpty}>Müzik geçmişin analiz ediliyor</div>
          </section>
          <section className={styles.insightCard} aria-label="Keşfet">
            <p className={styles.insightCardEyebrow}>Keşfet</p>
            <DiscoverPagesCard />
          </section>
        </div>
      </>
    )
  }

  const hourlyPattern = pkg.hourly
  const platformBreakdown = pkg.platforms

  const peakHour = hourlyPattern.length > 0
    ? hourlyPattern.reduce((best, h) => (h.play_count > best.play_count ? h : best), hourlyPattern[0])
    : null
  const peakLabel = peakHour
    ? `${String(peakHour.hour).padStart(2, '0')}:00 – ${String((peakHour.hour + 1) % 24).padStart(2, '0')}:00`
    : '—'

  // 2026-07-28 (Efendim): /gecmis + /mood mobilde ANA giriş noktası — alt menüde
  // yer yok (5 slot dolu). Eski kodda keşif kartı YALNIZ tek platformlu kullanıcıda
  // görünüyordu; çok platformlularda (kullanıcıların %91'i, Efendim dahil) donut
  // onun yerine geçip Geçmiş+Anlar'a mobil erişimi TAMAMEN kapatıyordu. Çözüm:
  // keşif kartını üstteki insightRow grid'inden ayır, HER kullanıcıda görünen
  // tam-genişlik bağımsız satır yap. Çok platformluda donut da korunur (satırda),
  // tek platformluda donut zaten anlamsız (tek dilim) — o yüzden keşif kartı
  // ikinci hücreyi doldurur, ayrıca alttaki satır tekrar etmesin diye gizlenir.
  const multiPlatform = platformBreakdown.length > 1

  return (
    <>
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
            → çakışma, kaldırıldı. Çok platformluda yanına "Platform Dağılımı"
            donut'u gelir (gerçek dağılım). Tek platformluda donut anlamsız (tek
            dilim) → ikinci hücreyi keşif kartı doldurur. */}
        {multiPlatform ? (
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

      {/* Keşif kartı ayrı tam-genişlik satır: çok platformluda donut yukarıda
          kaldığı için Geçmiş+Anlar girişi burada garanti edilir (mobilde tek
          erişim noktası). Tek platformluda kart zaten yukarıda göründü → tekrar
          etmemek için burada gizlenir. */}
      {multiPlatform && (
        <section className={styles.discoverCard} aria-label="Keşfet">
          <p className={styles.insightCardEyebrow}>Keşfet</p>
          <DiscoverPagesCard />
        </section>
      )}
    </>
  )
}
