import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowRight, Upload, Link2, Disc3 } from 'lucide-react'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { triggerUserRefresh } from '@/lib/sync/trigger-refresh'
import { CoverArt } from '@/components/media/cover-art'
import { StatBar } from '@/components/dashboard/StatBar'
import { FreshnessBar } from '@/components/dashboard/freshness-bar'
import { PhaseBanner } from '@/components/phase/phase-banner'
import { getPhaseState } from '@/lib/phase/read'
import { Skeleton } from '@/components/ui/skeleton'
import {
  getDashboardStats,
  getRecentActivity,
  getTopTracks,
  getTopArtists,
  getTotalListeningTime,
  type Period,
} from '@/lib/analytics/engine'
import { PeriodSelector } from '@/components/recap/period-selector'
import { getLatestMonthlyRecap, getLatestYearlyRecap } from '@/lib/recap/read'
import { ListeningsContent } from './listenings-content'
import { InsightsRow } from './insights-row'
import styles from './dashboard.module.css'

const VALID_PERIODS: Period[] = ['week', 'month', 'year', 'alltime']

function parsePeriod(raw: string | undefined): Period {
  if (raw && (VALID_PERIODS as string[]).includes(raw)) return raw as Period
  return 'month'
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
  const period = parsePeriod(resolvedParams.period)

  // P0.3 — faz durumu. `cache()`'li: layout zaten çağırdıysa ek sorgu YOK.
  const phaseState = await getPhaseState(user.id)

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
      getDashboardStats(user.id),
      getRecentActivity(user.id, 5),
      getTotalListeningTime(user.id, period),
      getTopTracks(user.id, period, 5),
      getTopArtists(user.id, period, 5),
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

  // P0.3 — faz kilidi. `hasData` artık YALNIZ "veri var mı" demek değil:
  // Faz 3'ün altındaki kullanıcıya geçmişe dayalı hiçbir bölüm gösterilmez.
  // (Efendim ölçtü, 2026-07-29: kilit yalnız rotalara uygulanmıştı; dashboard
  // içindeki "Tüm Zamanlar", top listeler, son dinlenenler ve StatBar hâlâ
  // ZIP verisini sızdırıyordu → Faz 2 gerçekçi olmuyordu.)
  const hasData = phaseState.capabilities.canSeeHistory && dashStats.uniqueTracks > 0

  return (
    <div className={styles.page}>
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

      {/* ── Alltime stat bar — geçmişe dayalı, faz kilidine tabi ── */}
      {hasData && <StatBar stats={stats} />}

      {/* ── Hızlı Başlangıç (sadece veri yoksa) ── */}
      {!hasData && (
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
                  Dinleme geçmişini ZIP olarak yükle. İstatistiklerin otomatik işlenir.
                </span>
              </div>
              <div className={styles.actionArrow}><ArrowRight size={16} /></div>
            </Link>
            <div className={styles.actionsBentoRight}>
              <Link href="/data" className={styles.actionCard}>
                <div className={styles.actionIcon}><Link2 size={16} strokeWidth={1.5} /></div>
                <div className={styles.actionBody}>
                  <span className={styles.actionTitle}>Platform bağla</span>
                  <span className={styles.actionDesc}>Spotify hesabını bağla.</span>
                </div>
                <div className={styles.actionArrow}><ArrowRight size={14} /></div>
              </Link>
              {/* Kilitli sayfaya götüren kart gösterilmez (faz kilidi). */}
              {phaseState.capabilities.canSeeRecap && (
                <Link href="/recap" className={styles.actionCard}>
                  <div className={styles.actionIcon}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
                    </svg>
                  </div>
                  <div className={styles.actionBody}>
                    <span className={styles.actionTitle}>Recaplerini gör</span>
                    <span className={styles.actionDesc}>Aylık ve yıllık dinleme özetlerin.</span>
                  </div>
                  <div className={styles.actionArrow}><ArrowRight size={14} /></div>
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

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
            <Link href={`/recap/${lastMonthlyRecap.period_label}`} className={styles.recapQuickCard}>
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
            <Link href={`/recap/${lastYearlyRecap.period_label}`} className={styles.recapQuickCard}>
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

      {/* ── Your Listenings — period-selectable ──
          🔴 Faz kilidi: "Tüm Zamanlar / Yıllık" seçenekleri ve top listeler
          tamamen Streaming History ZIP'ine dayanır (Efendim 2026-07-29 tespiti:
          "tüm zamanlar ve yıllık veriler zip ile gelen verilerdi, hâlâ
          görünüyor"). Faz 3 altında bu bölüm HİÇ render edilmez. */}
      {hasData && (
        <section className={styles.listeningsSection}>
          <div className={styles.listeningSectionHeader}>
            <span className={styles.sectionLabel}>Dinlemelerim</span>
            <PeriodSelector value={period} basePath="/dashboard" />
          </div>

          <ListeningsContent
            period={period}
            summary={summary}
            topTracks={topTracks}
            topArtists={topArtists}
          />
        </section>
      )}

      {/* ── Dinleme Dağılımı + Platform Dağılımı ──
          B2.4: en ağır 2 RPC'yi taşıyan bölüm — Suspense ile ayrıca akar,
          sayfanın geri kalanı bu sorguları beklemez. */}
      {hasData && (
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

      {/* ── CTA kartları — Taste / Playlists (2026-07-17: Profil kartı kaldırıldı,
          navbar'da zaten var; Playlist artık Taste ile aynı imza-kart dilinde,
          ayırt edici detay: hero kelime yerine playlist sayısı) ── */}
      <div className={styles.ctaGrid}>
        {/* Taste kartı kilitli sayfaya götürmemeli — faz kilidine tabi. */}
        {phaseState.capabilities.canSeeTaste && (
          <Link href="/taste" className={`${styles.ctaCard} ${styles.ctaCardAccent}`}>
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

        <Link href="/playlists" className={`${styles.ctaCard} ${styles.ctaCardPlaylist}`}>
          <div className={styles.ctaCardContent}>
            <span className={styles.ctaEyebrow}>Playlistlerim</span>
            <span className={styles.ctaHeroCount}>{playlistCount}</span>
            <span className={styles.ctaBody}>Otomatik playlist&apos;lerin ve geçişlerin</span>
          </div>
          <span className={styles.ctaCTA}>
            Görüntüle
            <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2 6h8M7 3l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </span>
        </Link>
      </div>
    </div>
  )
}
