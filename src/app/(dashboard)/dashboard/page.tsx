import { Suspense } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowRight, Upload, Link2, Disc3 } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { CoverArt } from '@/components/media/cover-art'
import { StatBar } from '@/components/dashboard/StatBar'
import { FreshnessBar } from '@/components/dashboard/freshness-bar'
import { PhaseBanner } from '@/components/phase/phase-banner'
import { getPhaseState, sourceFilter } from '@/lib/phase/read'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getDashboardStats,
  getRecentActivity,
  getTopTracks,
  getTopArtists,
  getTotalListeningTime,
  type Period,
} from '@/lib/analytics/engine'
import { getLatestMonthlyRecap, getLatestYearlyRecap } from '@/lib/recap/read'
import { handleCardGlow } from '@/lib/cursor-glow'
import { InsightsRow } from './insights-row'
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
const PeriodSelector = dynamic(() =>
  import('@/components/recap/period-selector').then((m) => ({ default: m.PeriodSelector })),
)

/**
 * URL'den gelen dönemi doğrular.
 *
 * 🔴 `allowed` faz kilidinin bir parçası: Faz 2'de yalnız hafta/ay geçerlidir.
 * Bu kontrol olmadan `?period=alltime` yazan Faz 2 kullanıcısı ZIP verisini
 * görürdü — nav'ı gizlemek yetmez, parametre de süzülmeli.
 */
function parsePeriod(raw: string | undefined, allowed: Period[]): Period {
  if (raw && (allowed as string[]).includes(raw)) return raw as Period
  return allowed.includes('month') ? 'month' : (allowed[0] ?? 'month')
}

function formatRelativeTime(isoString: string): string {
  const diff = Date.now() - new Date(isoString).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'Az önce'
  if (m < 60) return `${m}dk önce`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h} sa önce`
  const d = Math.floor(h / 24)
  return `${d}g önce`
}

function formatMinutes(minutes: number): string {
  if (minutes === 0) return '0'
  if (minutes < 60) return `${minutes}dk`
  const h = Math.floor(minutes / 60)
  if (h < 24) return `${h}s`
  const d = Math.floor(h / 24)
  return `${d}g`
}

/** Günün saatine göre selamlama (Europe/Istanbul — sunucu UTC'de çalışır,
 *  timezone.ts ile aynı referans dilim). Efendim 2026-07-17: statik "Merhaba"
 *  yerine saate göre dinamik karşılama. */
function timeGreeting(): string {
  const hour = parseInt(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Istanbul',
      hour: '2-digit',
      hour12: false,
    }).format(new Date()),
    10
  ) % 24
  if (hour >= 6 && hour <= 11) return 'Günaydın'
  if (hour >= 12 && hour <= 17) return 'İyi günler'
  if (hour >= 18 && hour <= 22) return 'İyi akşamlar'
  return 'İyi geceler'
}

interface DashboardPageProps {
  searchParams: Promise<{ period?: string }>
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const user = await requireAuth()

  // FAZ 2: kullanıcı geldi → recently-played'i arka planda tazele (fire-and-forget,
  // sayfayı bloklamaz; debounce worker'da). Cron güvenlik ağı olarak kalır.
  void triggerUserRefresh(user.id, 'recently_played')

  const resolvedParams = await searchParams

  // P0.3 — faz durumu. `cache()`'li: layout zaten çağırdıysa ek sorgu YOK.
  const phaseState = await getPhaseState(user.id)
  const caps = phaseState.capabilities

  // P0.6 — kaynak süzgeci. Faz 2'de yalnız canlı API verisi okunur; Faz 3+'ta
  // `undefined` → tüm kaynaklar (bugüne kadarki davranış, regresyon yok).
  const source = sourceFilter(caps.historyWindow)

  // P0.6 — Faz 2'de dönem seçici yalnız Hafta + Ay (Efendim onayı 2026-07-30).
  // API penceresi ~20 gün; "Tüm Zamanlar"/"Yıllık" burada yanıltıcı olurdu.
  const allowedPeriods: Period[] = caps.canSeeHistory
    ? ['week', 'month', 'year', 'alltime']
    : ['week', 'month']

  // Dönem faz kilidine tabi — parametre de süzülür (bkz. parsePeriod notu).
  const period = parsePeriod(resolvedParams.period, allowedPeriods)

  const email = user.email ?? ''
  const namePart = email.split('@')[0] ?? ''
  const displayName = user.user_metadata?.display_name as string | undefined
  const name = displayName ?? namePart

  const supabase = await createClient()

  // B2.4 (2026-07-19): en ağır 2 RPC (hourly/platform) bu Promise.all'dan
  // çıkarıldı — artık InsightsRow içinde <Suspense> ile ayrıca akıyor, sayfanın
  // üst bölümleri onları beklemiyor.
  const [
    dashStats, recentPlays, summary, topTracks, topArtists,
    lastMonthlyRecap, lastYearlyRecap, platformConnections, playlistCountResp,
  ] =
    await Promise.all([
      getDashboardStats(user.id, source),
      getRecentActivity(user.id, 5, source),
      getTotalListeningTime(user.id, period, source),
      getTopTracks(user.id, period, 5, source),
      getTopArtists(user.id, period, 5, source),
      getLatestMonthlyRecap(user.id),
      getLatestYearlyRecap(user.id),
      supabase
        .from('platform_connections')
        .select('last_recently_played_sync_at')
        .eq('user_id', user.id)
        .eq('is_active', true),
      supabase
        .from('playlists')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id),
    ])

  const playlistCount = playlistCountResp.count ?? 0

  const syncTimestamps = (platformConnections.data ?? [])
    .map((c) => c.last_recently_played_sync_at)
    .filter((t): t is string => Boolean(t))

  const lastSyncAt = syncTimestamps.length
    ? syncTimestamps.reduce((latest, t) => (new Date(t) > new Date(latest) ? t : latest))
    : null

  const lastSyncLabel = lastSyncAt ? formatRelativeTime(lastSyncAt) : null

  // Tür kutusu: yalnız toplam tür SAYISI, diğer 3 kutuyla aynı hiyerarşi
  // (2026-07-18, Efendim revizyonu: chip listesi kaldırıldı — "dört kart aynı
  // hiyerarşiye sahip olmalı, sadece tek kartın ekstra bilgi göstermesi görsel
  // dengeyi bozuyor". Chip'ler dün eklenmişti, bugün geri alınıyor.)
  const stats = [
    {
      raw: dashStats.uniqueTracks,
      display: dashStats.uniqueTracks.toLocaleString('tr-TR'),
      label: 'Şarkı',
    },
    {
      raw: dashStats.uniqueArtists,
      display: dashStats.uniqueArtists.toLocaleString('tr-TR'),
      label: 'Sanatçı',
    },
    {
      raw: dashStats.topGenres.length,
      display: dashStats.topGenres.length.toLocaleString('tr-TR'),
      label: 'Tür',
    },
    {
      raw: dashStats.totalMinutes,
      display: formatMinutes(dashStats.totalMinutes),
      label: 'Dinleme',
    },
  ]

  // P0.6 — 🔴 Bu satır iki turda düzeltildi, hikâyesi ders niteliğinde:
  //
  //  1) P0'da kilit yalnız ROTALARA uygulanmıştı → dashboard içindeki StatBar,
  //     "Tüm Zamanlar", top listeler ZIP verisini sızdırıyordu (Efendim, 29 Tem).
  //  2) Düzeltirken `canSeeHistory && ...` yazdım → bu sefer FAZLA GENİŞ kesti:
  //     ZIP kapanırken canlı API verisi de kapandı, Faz 2 boş ekran oldu
  //     (Efendim, 30 Tem: "Spotify API bağlı ama ona bağlı özellikler hiç yok").
  //
  // Doğrusu: veri gösterilir mi sorusu "hangi KAYNAK okunabilir"e bağlı.
  // `source` süzgeci Faz 2'de yalnız `api_realtime` okur; `uniqueTracks` de o
  // pencereden sayıldığı için tek koşul yeterli — faz ayrımı süzgecin içinde.
  //
  //  3) 2026-07-31 (paket #4): `uniqueTracks > 0` bir kez daha yetmez oldu.
  //     Paket (`user_stats_pkg`) henüz üretilmemişse sayılar SIFIR değil
  //     BİLİNMİYOR — sıfırı "veri yok" sanıp Hızlı Başlangıç'ı açsaydık,
  //     ZIP'i olan kullanıcıya "Spotify geçmişini yükle" derdik. Aynı sınıf
  //     hata, üçüncü kez. `packageMissing` bu yüzden AYRI durum.
  const statsPreparing = dashStats.packageMissing === true
  const hasData =
    caps.historyWindow !== 'none' && !statsPreparing && dashStats.uniqueTracks > 0

  // Faz 2'de gösterilen sayılar KISA pencereden geliyor; kullanıcı bunu tüm
  // geçmişi sanmasın diye StatBar'a bir bağlam etiketi geçilir.
  const statsWindowLabel =
    caps.historyWindow === 'api' && recentPlays.length > 0
      ? 'Spotify bağlantından beri'
      : null

  return (
    <div className={styles.page}>
      {/* ── HERO bölgesi — karşılama + KPI + grafikler (FAZ DASHBOARD-REDESIGN,
          2026-08-13: 768px+ genişlikte sol/ana kolon, ≥1200px'te 1.3fr). ── */}
      <div className={styles.zoneHero}>
      {/* ── Welcome header ── */}
      <header className={styles.header}>
        <span className={styles.eyebrow}>Genel Bakış</span>
        <h1 className={styles.welcomeTitle}>
          {timeGreeting()}, <em>{name}</em>
        </h1>
      </header>

      {/* P0.3: ZIP işleniyor / bir dosya eksik → sessiz kalma, durumu söyle. */}
      <PhaseBanner state={phaseState} />

      <FreshnessBar lastSyncLabel={lastSyncLabel} />

      {/* ── Stat bar — Faz 2'de API penceresinden, Faz 3+'ta tüm geçmişten ── */}
      {hasData && <StatBar stats={stats} windowLabel={statsWindowLabel} />}

      {/* Paket henüz üretilmedi (ZIP yeni işlendi / faz yeni geçti). Sayılar
          sıfır DEĞİL, bilinmiyor — canlı hesaba düşmek yerine durumu söyleriz
          (§12.4-A). Gece cron'u üretecek. */}
      {statsPreparing && (
        <p className={styles.statsPreparing} role="status">
          Müzik geçmişin analiz ediliyor — istatistiklerin birazdan hazır.
        </p>
      )}

      {/* ── Hızlı Başlangıç ──
          🔴 Faz kilidi dersi (Efendim, 2026-07-30): bu bölüm eskiden `!hasData`
          ile açılıyordu ve içindeki "Platform bağla" kartı, Spotify BAĞLI olan
          Faz 2 kullanıcısına da görünüyordu. Kartlar artık veri durumuna değil,
          kullanıcının gerçekten eksik olan ADIMINA bakıyor:
            • Spotify bağlı değil (Faz 1)  → "Platform bağla"
            • ZIP yüklenmemiş (Faz 1–2)    → "Spotify geçmişini yükle"
          İkisi de tamamsa bölüm hiç render edilmez. */}
      {!caps.canSeeHistory && (
        <section>
          <span className={styles.sectionLabel}>Hızlı Başlangıç</span>
          <div className={styles.actionsBento} style={{ marginTop: 'var(--space-4)' }}>
            <Link href="/data" className={`${styles.actionCard} ${styles.actionCardLarge}`}>
              <div className={styles.actionIcon}>
                <Upload size={18} strokeWidth={1.5} />
              </div>
              <div className={styles.actionBody}>
                <span className={styles.actionTitle}>Spotify geçmişini yükle</span>
                <span className={styles.actionDesc}>
                  {caps.canSeePlaylists
                    ? 'Recap, müzik zevkin ve yolculuğun bu dosyayla açılıyor. Şu an yalnız bağlantıdan sonrasını görüyorsun.'
                    : 'Dinleme geçmişini ZIP olarak yükle. İstatistiklerin otomatik işlenir.'}
                </span>
              </div>
              <div className={styles.actionArrow}><ArrowRight size={16} /></div>
            </Link>
            <div className={styles.actionsBentoRight}>
              {/* Spotify zaten bağlıysa bu kart anlamsız — Faz 2'de gizlenir. */}
              {!caps.canSeePlaylists && (
                <Link href="/data" className={styles.actionCard}>
                  <div className={styles.actionIcon}><Link2 size={16} strokeWidth={1.5} /></div>
                  <div className={styles.actionBody}>
                    <span className={styles.actionTitle}>Platform bağla</span>
                    <span className={styles.actionDesc}>Spotify hesabını bağla.</span>
                  </div>
                  <div className={styles.actionArrow}><ArrowRight size={14} /></div>
                </Link>
              )}
              {/* Faz 2'de playlist'ler zaten açık — kullanıcıyı oraya yönlendir. */}
              {caps.canSeePlaylists && (
                <Link href="/playlists" className={styles.actionCard}>
                  <div className={styles.actionIcon}><Disc3 size={16} strokeWidth={1.5} /></div>
                  <div className={styles.actionBody}>
                    <span className={styles.actionTitle}>Çalma listelerin</span>
                    <span className={styles.actionDesc}>
                      Spotify listelerini gör, öneriler al.
                    </span>
                  </div>
                  <div className={styles.actionArrow}><ArrowRight size={14} /></div>
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ── Dinleme Dağılımı + Platform Dağılımı ── (InsightsRow, aşağıda
          taşındı — sırası Dinlemelerim'den ÖNCEye alındı, hero bölgesinin
          grafik bloğu burada kapanır) ── */}
      {caps.canSeeHistory && dashStats.uniqueTracks > 0 && (
        <Suspense
          fallback={
            <div className={styles.insightRow}>
              <section className={styles.insightCard} aria-label="Dinleme dağılımı yükleniyor">
                <p className={styles.insightCardEyebrow}>Dinleme Dağılımı</p>
                <Skeleton height="8rem" width="100%" radius="8px" style={{ marginTop: '1rem' }} />
              </section>
              <section className={styles.insightCard} aria-label="Platform dağılımı yükleniyor">
                <p className={styles.insightCardEyebrow}>Platform Dağılımı</p>
                <Skeleton height="8rem" width="100%" radius="8px" style={{ marginTop: '1rem' }} />
              </section>
            </div>
          }
        >
          <InsightsRow userId={user.id} />
        </Suspense>
      )}
      </div>
      {/* ── /HERO — MID bölgesi başlar: aktivite + listeler ── */}
      <div className={styles.zoneMid}>

      {/* ── Recently Played — Son 5 şarkı (geçmiş verisi → faz kilidi) ── */}
      {hasData && recentPlays.length > 0 && (
        <section className={styles.recentPlayedSection}>
          <span className={styles.sectionLabel}>Son Dinlenenler</span>
          <div className={styles.recentList} style={{ marginTop: 'var(--space-4)' }}>
            {recentPlays.map((play, i) => (
              <div key={i} className={styles.recentItem}>
                {play.track_id ? (
                  <CoverArt
                    kind="track"
                    id={play.track_id}
                    size={36}
                    alt=""
                    // Plan 08: kapak DB'den hazır geldiyse `src` ile basılır —
                    // observer kurulmaz, istek atılmaz. `null` ise (henüz hiç
                    // çekilmemiş şarkı) bileşen lazy yola düşüp çeker ve
                    // arka planda DB'ye yazar.
                    src={play.image_url ?? null}
                    fallbackTitle={play.raw_track_name ?? undefined}
                    fallbackSubtitle={play.raw_artist_name ?? undefined}
                    fallback={<Disc3 size={15} strokeWidth={1.5} />}
                  />
                ) : (
                  <div className={styles.recentCoverPlaceholder} aria-hidden="true" />
                )}
                <div className={styles.recentInfo}>
                  {play.track_id ? (
                    <Link href={`/track/${play.track_id}`} className={`${styles.recentTrack} entity-link`}>
                      {play.raw_track_name ?? '—'}
                    </Link>
                  ) : (
                    <span className={styles.recentTrack}>{play.raw_track_name ?? '—'}</span>
                  )}
                  {play.raw_artist_name ? (
                    <Link
                      href={`/artist/${encodeURIComponent(play.raw_artist_name)}`}
                      className={`${styles.recentArtist} entity-link`}
                    >
                      {play.raw_artist_name}
                    </Link>
                  ) : (
                    <span className={styles.recentArtist}>—</span>
                  )}
                </div>
                <span className={styles.recentTime}>
                  {formatRelativeTime(play.played_at)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Your Listenings — period-selectable ──
          🔴 Faz kilidi iki turda oturdu:
          • 29 Tem: bölüm tamamen kapatıldı (ZIP sızıntısı vardı).
          • 30 Tem: FAZLA kapatılmış olduğu görüldü — Faz 2'de canlı API verisiyle
            hafta/ay anlamlı (Ferzan: 162 şarkı/hafta, 404/ay). Bölüm açık, ama
            dönem seçici `allowedPeriods` ile sınırlı: Tüm Zamanlar + Yıllık
            gerçekten ZIP ister, o ikisi Faz 3'te açılıyor. */}
      {hasData && (
        <section className={styles.listeningsSection}>
          <div className={styles.listeningSectionHeader}>
            <span className={styles.sectionLabel}>Dinlemelerim</span>
            <PeriodSelector value={period} basePath="/dashboard" periods={allowedPeriods} />
          </div>

          <ListeningsContent
            period={period}
            summary={summary}
            topTracks={topTracks}
            topArtists={topArtists}
          />
        </section>
      )}
      </div>
      {/* ── /MID — ASIDE bölgesi başlar: Recap kartları + TASTE promosu
          (FAZ DASHBOARD-REDESIGN, madde 1 "Quick Actions & Widgets" kolonu) ── */}
      <div className={styles.zoneAside}>

      {/* ── Your Recaps — hızlı erişim ──
          🔴 Faz kilidi: recap'ler Streaming History ZIP'ine dayanır (Efendim
          2026-07-29 ikinci denetimi: "recapler hâlâ görülüyor"). Faz 3 altında
          kullanıcının recap kaydı DB'de dursa bile gösterilmez — kilitli
          /recap/[period] sayfasına götüren bağlantı sunmayız. */}
      {phaseState.capabilities.canSeeRecap && (
      <section className={styles.recapsSection}>
        <span className={styles.sectionLabel}>Recaplerın</span>
        <div className={styles.recapCardGrid} style={{ marginTop: 'var(--space-4)' }}>
          {lastMonthlyRecap ? (
            <Link
              href={`/recap/${lastMonthlyRecap.period_label}`}
              className={styles.recapQuickCard}
              onMouseMove={handleCardGlow}
            >
              <span className={styles.recapQuickEyebrow}>Son Aylık</span>
              <span className={styles.recapQuickTitle}>{lastMonthlyRecap.period_label}</span>
              <span className={styles.recapQuickSub}>Recap&apos;ı aç</span>
              <ArrowRight size={14} className={styles.recapQuickArrow} />
            </Link>
          ) : (
            <div className={styles.recapQuickCard} aria-disabled="true">
              <span className={styles.recapQuickEyebrow}>Son Aylık</span>
              <span className={styles.recapQuickTitle}>Hazırlanıyor</span>
              <span className={styles.recapQuickSub}>Ay tamamlanınca görünecek</span>
            </div>
          )}
          {lastYearlyRecap ? (
            <Link
              href={`/recap/${lastYearlyRecap.period_label}`}
              className={styles.recapQuickCard}
              onMouseMove={handleCardGlow}
            >
              <span className={styles.recapQuickEyebrow}>Son Yıllık</span>
              <span className={styles.recapQuickTitle}>{lastYearlyRecap.period_label}</span>
              <span className={styles.recapQuickSub}>Recap&apos;ı aç</span>
              <ArrowRight size={14} className={styles.recapQuickArrow} />
            </Link>
          ) : (
            <div className={styles.recapQuickCard} aria-disabled="true">
              <span className={styles.recapQuickEyebrow}>Son Yıllık</span>
              <span className={styles.recapQuickTitle}>Hazırlanıyor</span>
              <span className={styles.recapQuickSub}>Dinleme geçmişini yükleyince hazırlanır</span>
            </div>
          )}
        </div>
      </section>
      )}

      {/* ── CTA kartı — Taste (2026-07-17: Profil kartı kaldırıldı, navbar'da
          zaten var; Playlistlerim CTA'sı 2026-08-07'de kaldırıldı — navbar'da
          kendi sekmesi var). Widget kolonunda dikey son öğe. ── */}
      <div className={styles.ctaGrid}>
        {/* Taste kartı kilitli sayfaya götürmemeli — faz kilidine tabi. */}
        {phaseState.capabilities.canSeeTaste && (
          <Link
            href="/taste"
            className={`${styles.ctaCard} ${styles.ctaCardAccent}`}
            onMouseMove={handleCardGlow}
          >
            <div className={styles.ctaCardContent}>
              <span className={styles.ctaEyebrow}>Müzik Zevkin</span>
              <span className={styles.ctaHero}>TASTE</span>
              <span className={styles.ctaBody}>Sana özel hazırlanmış müzik zevki haritası</span>
            </div>
            <span className={styles.ctaCTA}>
              Keşfet
              <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </span>
          </Link>
        )}
      </div>
      </div>
    </div>
  )
}
