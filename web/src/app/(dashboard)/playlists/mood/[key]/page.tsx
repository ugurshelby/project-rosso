import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth'
import { moodSpotifyDurumunuDogrula } from '@/lib/services/mood-spotify-dogrula'
import { moodByKey, getMoodPackage, getMoodWorkspace, getMoodEtiketleri } from '@/lib/analytics/mood'
import { MoodWorkspace } from '@/components/mood/mood-workspace'
import { MoodHero } from '@/components/mood/mood-hero'
import { getT } from '@/lib/i18n/server'
import { formatNumber } from '@/lib/i18n'
import playlistDetailStyles from '@/components/playlists/playlist-detail.module.css'
import growthStyles from '@/components/playlists/playlist-growth-chart.module.css'
import styles from '@/components/mood/mood.module.css'

interface PageProps {
  params: Promise<{ key: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params
  const mood = moodByKey(key)
  // Marka son eki kök şablondan (`%s — Rosso`) gelir; burada da yazmak
  // başlığı "The Quiet Side — Rosso — Rosso" yapıyordu (2026-09-22, ölçüldü).
  return { title: mood ? mood.title : 'Anlar' }
}

/**
 * Mood detay — playlist DETAY sayfasıyla BİREBİR aynı yapı: hero + TrackTable
 * (gerçek playlist bileşeni). Fark yalnız "Spotify'a ekle" (mood'un playlist'i yok,
 * kullanıcı isterse oluşturur).
 */
export default async function MoodDetailPage({ params }: PageProps) {
  const { key } = await params
  const mood = moodByKey(key)
  if (!mood) notFound()

  const user = await requireAuth()
  // 2026-07-30: Efendim'in ürün kararı — mood playlist'leri sabit 50 şarkı
  // (`MOOD_TRACK_LIMIT`). Eskiden 40'tı; liste sayfası ise 30 istiyordu, yani
  // aynı mood iki yerde iki farklı uzunlukta görünüyordu.
  //
  // 2026-08-01 (Aşama 3 · paket #6): sayfa `mood_pkg`'den okuyor (0169+0171) —
  // ~300 ms → 0,071 ms. Paket yoksa CANLI HESABA DÜŞMEZ, "hazırlanıyor" der
  // (§12.4-A). `/api/mood/create-playlist` bilinçli olarak RPC'de kaldı:
  // Spotify'a bayat liste yazmamak için.
  // Paket (cron üretimi) ve çalışma alanı (kullanıcı niyeti) PARALEL okunur —
  // ikisi ayrı tablo (migration 0255), biri diğerini beklemez.
  //
  // PLAN 1.3 (2026-10-30): "Spotify'a eklendi" durumu önce Spotify'la doğrulanır —
  // liste orada silindiyse çalışma alanı temizlenir ve sayfa "ekle" durumuyla açılır.
  // Doğrulama yalnız çalışma alanı okumasını bekletir; hata olursa sayfa eski hâliyle açılır.
  const [pkg, calismaAlani, etiketler, { t, locale }] = await Promise.all([
    getMoodPackage(user.id, mood.key),
    moodSpotifyDurumunuDogrula(user.id, mood.key)
      .catch(() => null)
      .then(() => getMoodWorkspace(mood.key)),
    // Uygunluk etiketleri (migration 0338): yoksa boş → etiketsiz liste.
    getMoodEtiketleri(mood.key),
    getT(),
  ])
  const preparing = pkg === null
  const tracks = pkg ?? []

  const gizliKimlikler = new Set(calismaAlani.hiddenTrackIds)
  const gorunenParcalar = tracks.filter(
    (tr) => tr.trackId && !gizliKimlikler.has(tr.trackId),
  )
  const gorunenSarkiSayisi = gorunenParcalar.length

  // Mood analitik özeti — gerçek paketten hesaplanır (sahte veri yok).
  const artistCounts = new Map<string, number>()
  for (const tr of gorunenParcalar) {
    const artist = tr.artistName?.trim()
    if (!artist) continue
    artistCounts.set(artist, (artistCounts.get(artist) ?? 0) + 1)
  }
  const uniqueArtistCount = artistCounts.size
  let topArtist: string | null = null
  let topArtistCount = 0
  for (const [artist, count] of artistCounts.entries()) {
    if (count > topArtistCount) {
      topArtist = artist
      topArtistCount = count
    }
  }
  const taggedCount = tracks.filter((tr) => tr.trackId && etiketler[tr.trackId]).length
  const showInsights = !preparing && gorunenSarkiSayisi > 0

  // Mood şarkılarını TrackTable'ın beklediği satır şekline map et.
  const trackRows = tracks.map((tr, i) => ({
    position: i,
    tracks: tr.trackId
      ? {
          id: tr.trackId,
          title: tr.title,
          artist_name: tr.artistName ?? '',
          isrc: null,
          duration_ms: null,
          album: null,
          album_image_url: tr.imageUrl,
          spotify_id: tr.spotifyId,
        }
      : null,
  }))

  return (
    <div className={playlistDetailStyles.detailPage}>
      <MoodHero
        moodKey={mood.key}
        title={mood.title}
        tagline={mood.tagline}
        trackCount={gorunenSarkiSayisi}
        exportedAt={calismaAlani.exportedAt}
        exportedPlaylistId={calismaAlani.exportedPlaylistId}
        weeklySyncEnabled={calismaAlani.weeklySyncEnabled}
        hasInsights={showInsights}
      />

      <section
        className={playlistDetailStyles.trackSection}
        aria-label={t('playlists.moodDetail.tracksAriaLabel')}
      >
        {preparing ? (
          <p className={styles.preparing} role="status">
            {t('playlists.moodDetail.preparing')}
          </p>
        ) : (
          <MoodWorkspace
            moodKey={mood.key}
            rows={trackRows}
            initialHidden={calismaAlani.hiddenTrackIds}
            initialEtiketler={etiketler}
          />
        )}
      </section>

      {showInsights && (
        <section
          id="mood-insights"
          className={growthStyles.card}
          aria-labelledby="mood-insights-title"
        >
          <header className={growthStyles.head}>
            <div className={growthStyles.headLeft}>
              <span className={growthStyles.eyebrow}>{t('mood.insights.eyebrow')}</span>
              <h2 id="mood-insights-title" className={growthStyles.title}>
                {t('mood.insights.title', { title: mood.title })}
              </h2>
            </div>
          </header>

          <div className={growthStyles.metricsGrid}>
            <div className={growthStyles.metricTile}>
              <span className={growthStyles.metricLabel}>{t('mood.insights.tracksLabel')}</span>
              <span className={growthStyles.metricValue}>
                {formatNumber(gorunenSarkiSayisi, locale)}
              </span>
            </div>
            <div className={growthStyles.metricTile}>
              <span className={growthStyles.metricLabel}>{t('mood.insights.artistsLabel')}</span>
              <span className={growthStyles.metricValue}>
                {formatNumber(uniqueArtistCount, locale)}
              </span>
            </div>
            <div className={growthStyles.metricTile}>
              <span className={growthStyles.metricLabel}>
                {topArtist ? t('mood.insights.anchorLabel') : t('mood.insights.curatedLabel')}
              </span>
              <span className={growthStyles.metricValueText} title={topArtist ?? undefined}>
                {topArtist ?? formatNumber(taggedCount, locale)}
              </span>
            </div>
          </div>

          <footer className={growthStyles.foot}>
            <p className={growthStyles.summary}>
              {t('mood.insights.summary', {
                tracks: formatNumber(gorunenSarkiSayisi, locale),
                artists: formatNumber(uniqueArtistCount, locale),
              })}
            </p>
            {topArtist && topArtistCount > 1 && (
              <p className={growthStyles.peak}>
                {t('mood.insights.topArtistLine', {
                  artist: topArtist,
                  count: formatNumber(topArtistCount, locale),
                })}
              </p>
            )}
          </footer>
        </section>
      )}
    </div>
  )
}
