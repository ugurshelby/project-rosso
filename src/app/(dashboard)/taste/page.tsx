import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import {
  getGenreDistribution,
  getChronotype,
  getLoyalArtists,
  getEraShift,
} from '@/lib/analytics/identity'
import styles from './taste.module.css'

const ERA_PLACEHOLDER_YEARS = ['2020', '2021', '2022', '2023', '2024', '2025'] as const

export default async function TastePage() {
  const user = await requireAuth()

  const [genre, chronotype, loyalArtists, eraShift] = await Promise.all([
    getGenreDistribution(user.id),
    getChronotype(user.id),
    getLoyalArtists(user.id, 5),
    getEraShift(user.id),
  ])

  // Hero headline depends on chronotype
  const heroHeadline = chronotype.available
    ? `Sen bir ${chronotype.label}sin`
    : 'Sen nasıl birini dinlersin?'

  // Compute max play_count for bar scaling
  const maxBarCount = chronotype.available
    ? Math.max(...chronotype.hourlyData.map((h) => h.play_count), 1)
    : 1

  // Placeholder artist ranks when no data
  const artistPlaceholders = ['01', '02', '03', '04', '05'] as const

  return (
    <>
      {/* ── Hero ── */}
      <section className={styles.hero} aria-label="Müzikal kimlik giriş">
        <span className={styles.heroEyebrow}>Müzikal Kimlik</span>
        <h1 className={styles.heroHeadingGhost}>
          {heroHeadline}
        </h1>
        <p className={styles.heroBody}>
          {chronotype.available
            ? `Dinleme alışkanlıkların müzikal kimliğini ortaya koyuyor.`
            : 'Export yüklediğinde müzikal örüntülerin burada çizilecek.'}
        </p>
      </section>

      {/* ── Chronotype panel ── */}
      <section className={styles.section} aria-label="Kronotype analizi">
        <span className={styles.sectionEyebrow}>Kronotype</span>

        <div className={styles.chronoBody}>
          <div className={styles.chronoLeft}>
            {chronotype.available ? (
              <>
                <p className={styles.chronoDisplay} aria-label="Kronotype etiketi">
                  {chronotype.label}
                </p>
                <p className={styles.chronoPlaceholder}>
                  Zirve saat {chronotype.peakHourLabel}
                </p>
              </>
            ) : (
              <>
                <p
                  className={styles.chronoDisplay}
                  aria-label="Kronotype bekleniyor"
                >
                  ---
                </p>
                <p className={styles.chronoPlaceholder}>Veri gerekiyor</p>
              </>
            )}
          </div>

          {/* Mini 24-bar strip */}
          <div
            className={styles.chronoMini}
            role="img"
            aria-label="Saatlik dinleme yoğunluğu mini grafiği"
          >
            {chronotype.available
              ? chronotype.hourlyData.map(({ hour, play_count }) => (
                  <div
                    key={hour}
                    className={[
                      styles.chronoMiniBar,
                      hour === chronotype.peakHour
                        ? styles.chronoMiniBarAccent
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{
                      height: `${Math.round((play_count / maxBarCount) * 100)}%`,
                    }}
                    aria-hidden="true"
                  />
                ))
              : Array.from({ length: 24 }, (_, i) => (
                  <div
                    key={i}
                    className={styles.chronoMiniBar}
                    style={{ height: '10%' }}
                    aria-hidden="true"
                  />
                ))}
          </div>
        </div>
      </section>

      {/* ── Genre map ── */}
      <section className={styles.section} aria-label="Tür haritası">
        <span className={styles.sectionEyebrow}>Tür Haritası</span>

        <div className={styles.genreGrid} role="list">
          {genre.available && genre.genres.length > 0
            ? genre.genres.map(({ genre: genreName, percentage }) => (
                <div
                  key={genreName}
                  className={styles.genreTile}
                  role="listitem"
                >
                  <div className={styles.genreTileLeft}>
                    <span className={styles.genreName}>{genreName}</span>
                    <span className={styles.genrePercent}>
                      {percentage.toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))
            : Array.from({ length: 6 }, (_, i) => (
                <div key={i} className={styles.genreTile} role="listitem">
                  <div className={styles.genreTileLeft}>
                    <span
                      className={styles.genreName}
                      aria-label="Tür bekleniyor"
                    >
                      ---
                    </span>
                    <span className={styles.genrePercent}>0%</span>
                  </div>
                </div>
              ))}
        </div>
      </section>

      {/* ── Loyal artists ── */}
      <section className={styles.section} aria-label="Sadık sanatçılar">
        <span className={styles.sectionEyebrow}>Sadık Sanatçılar</span>

        <ol className={styles.artistList}>
          {loyalArtists.length > 0
            ? loyalArtists.map((artist, idx) => (
                <li key={artist.artist_name} className={styles.artistRow}>
                  <span
                    className={styles.artistRank}
                    aria-label={`Sıralama ${String(idx + 1).padStart(2, '0')}`}
                  >
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className={styles.artistName}>
                    {artist.artist_name}
                  </span>
                  <span className={styles.artistStreak}>
                    {artist.years_active}
                  </span>
                </li>
              ))
            : artistPlaceholders.map((rank) => (
                <li key={rank} className={styles.artistRow}>
                  <span
                    className={styles.artistRank}
                    aria-label={`Sıralama ${rank}`}
                  >
                    {rank}
                  </span>
                  <span
                    className={styles.artistName}
                    aria-label="Sanatçı bekleniyor"
                  >
                    ---
                  </span>
                  <span className={styles.artistStreak}>
                    Export yüklediğinde görünecek
                  </span>
                </li>
              ))}
        </ol>
      </section>

      {/* ── Era shift ── */}
      <section className={styles.section} aria-label="Dönemsel değişim">
        <span className={styles.sectionEyebrow}>Dönemsel Değişim</span>

        <div className={styles.eraWrap}>
          <div className={styles.eraTimeline}>
            <div className={styles.eraLineTrack} aria-hidden="true" />
            <div className={styles.eraYears} role="list">
              {eraShift.available && eraShift.years.length > 0
                ? eraShift.years.map(({ year, top_artist }) => (
                    <div
                      key={year}
                      className={styles.eraYearItem}
                      role="listitem"
                      title={top_artist}
                    >
                      <div className={styles.eraDot} aria-hidden="true" />
                      <span className={styles.eraYear}>{year}</span>
                    </div>
                  ))
                : ERA_PLACEHOLDER_YEARS.map((year) => (
                    <div
                      key={year}
                      className={styles.eraYearItem}
                      role="listitem"
                    >
                      <div className={styles.eraDot} aria-hidden="true" />
                      <span className={styles.eraYear}>{year}</span>
                    </div>
                  ))}
            </div>
          </div>

          <p className={styles.eraBody}>
            {eraShift.available && eraShift.years.length > 0
              ? eraShift.years
                  .map(
                    ({ year, top_artist }) =>
                      `${year}: ${top_artist}`
                  )
                  .join(' → ')
              : 'Export yüklediğinde dinleme dönemlerin burada görünecek.'}
          </p>
        </div>
      </section>

      {/* ── CTA band ── */}
      <div className={styles.ctaBand}>
        <div className={styles.ctaBandLeft}>
          <p className={styles.ctaBandEyebrow}>Başlangıç</p>
          <p className={styles.ctaBandHeadline}>
            Export yükle ve müzikal kimliğini keşfet
          </p>
        </div>
        <Link
          href="/settings/export"
          className={styles.ctaButton}
          aria-label="Export yükleme sayfasına git"
        >
          Export yükle
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2.5 7h9M9 4l3 3-3 3"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Link>
      </div>
    </>
  )
}
