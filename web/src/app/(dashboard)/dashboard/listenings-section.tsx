import dynamic from 'next/dynamic'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getTopArtists,
  getTopTracks,
  getTotalListeningTime,
  type Period,
  type SourceFilter,
} from '@/lib/analytics/engine'
import styles from './dashboard.module.css'

/**
 * P0.2 — hydration yükü. **Ölçümle** seçildi, tahminle değil
 * (`lighthouse/10-08-2026/dashboard.json`).
 *
 * Tablo neyi söyledi:
 *   • LCP elemanı `<h1>` — sunucuda basılı, HTML'de HAZIR. TTFB 84 ms,
 *     ama `elementRenderDelay` **2.165 ms**: boyanamıyor çünkü ana thread
 *     tıkalı. Ana thread toplam 10,1 sn · Script Evaluation 3.196 ms.
 *   • Tek bir chunk (`25k72r…js`) **1.663 ms saf script evaluation** yakıyor.
 *     Karşılaştırma, "boyut = maliyet değil"in kanıtı: 65 KB'lık başka bir
 *     chunk yalnız 2,4 ms sürüyor. Sorun indirme değil ÇALIŞTIRMA.
 *   • `/dashboard`'da `motion/react`'i bundle'a sokan SADECE iki bileşen var:
 *     `ListeningsContent` ve `PeriodSelector`. Fold üstünde hiçbir şey
 *     motion kullanmıyor (shell, Sidebar, BottomNav, Toast, StatBar,
 *     FreshnessBar, CoverArt — hepsi ölçüldü, sıfır motion importu).
 *
 * Fold ölçüsü — ertelemenin görünürü geciktirmediğinin KANITI. Lighthouse
 * viewport'u 412×823 px; düğümlerin gerçek konumları raporda duruyor:
 *   `<h1>` (LCP)        → top **102 px**   (fold ÜSTÜ, dokunulmadı)
 *   Son Dinlenenler     → top 603–866 px   (fold sınırı, dokunulmadı)
 *   Dinlemelerim satır. → top **1.903 px** (fold'un ~2,3 ekran ALTI)
 *
 * Yani bu iki bileşen ilk ekranda GÖRÜNMÜYOR. `ssr: true` (varsayılan) —
 * HTML sunucuda üretilmeye devam eder, SEO ve ilk boyama korunur; ertelenen
 * yalnız JS'in inişi/çalışması. `ssr: false` KULLANILMADI: içerik sunucudan
 * kaybolur, boş kutu olarak boyanırdı.
 *
 * ⚠ Bu deseni bu dosyada icat etmedim — `lazy-visible-chart.tsx` aynı sayfada
 * recharts için aynı kararı verdi ve bir ders bıraktı: `dynamic` tek başına
 * indirmeyi ertelemeyebilir, o yüzden oradaki grafikler ayrıca
 * IntersectionObserver geçidi kullanıyor. Buradaki fark: bu bölüm zaten
 * `hasData` koşulunun arkasında ve fold'un çok altında.
 */
const ListeningsContent = dynamic(() =>
  import('./listenings-content').then((m) => ({ default: m.ListeningsContent })),
)

type PeriodData = {
  summary: Awaited<ReturnType<typeof getTotalListeningTime>>
  topTracks: Awaited<ReturnType<typeof getTopTracks>>
  topArtists: Awaited<ReturnType<typeof getTopArtists>>
}

interface ListeningsSectionProps {
  userId: string
  defaultPeriod: Period
  allowedPeriods: Period[]
  source: SourceFilter | undefined
}

/**
 * "Dinlemelerim" verisi — sayfadan ayrı akar (<Suspense>, page.tsx).
 *
 * Bütün dönemler baştan okunur ki dönem değiştirmek ağ beklemesin; bedeli
 * sayfanın en ağır sorgu grubu olmasıdır, o yüzden üst bölümleri bekletmez.
 */
export async function ListeningsSection({
  userId,
  defaultPeriod,
  allowedPeriods,
  source,
}: ListeningsSectionProps) {
  const entries = await Promise.all(
    allowedPeriods.map(async (p): Promise<[Period, PeriodData]> => {
      const [summary, topTracks, topArtists] = await Promise.all([
        getTotalListeningTime(userId, p, source),
        getTopTracks(userId, p, 5, source),
        getTopArtists(userId, p, 5, source),
      ])
      return [p, { summary, topTracks, topArtists }]
    }),
  )

  return (
    <section className={styles.listeningsSection}>
      <ListeningsContent
        defaultPeriod={defaultPeriod}
        allowedPeriods={allowedPeriods}
        initialDataByPeriod={Object.fromEntries(entries) as Record<Period, PeriodData>}
      />
    </section>
  )
}

export function ListeningsSectionSkeleton({ title }: { title: string }) {
  return (
    <section className={styles.listeningsSection} aria-busy="true">
      <h2 className={styles.sectionLabel}>{title}</h2>
      <Skeleton height="5rem" width="100%" radius="12px" style={{ marginTop: '1.5rem' }} />
      {Array.from({ length: 5 }, (_, i) => (
        <Skeleton key={i} height="3.25rem" width="100%" radius="10px" style={{ marginTop: '0.75rem' }} />
      ))}
    </section>
  )
}
