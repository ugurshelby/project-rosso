import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import {
  getGenreDistribution,
  getChronotype,
  getEraShift,
} from '@/lib/analytics/identity'
import styles from './taste.module.css'

// Genre → [from, to] colour pairs (matches colour-palettes.md)
const GENRE_COLORS: Record<string, { from: string; to: string; accent: string }> = {
  'Jazz':         { from: '#000080', to: '#D1B28F', accent: '#D1B28F' },
  'Blues':        { from: '#8B0000', to: '#4a0a0a', accent: '#CC3333' },
  'Metal':        { from: '#1a2a35', to: '#B0C4DE', accent: '#9EB3C7' },
  'Folk':         { from: '#A52A2A', to: '#D1B28F', accent: '#C8956C' },
  'Alternative':  { from: '#101010', to: '#606060', accent: '#888888' },
  'Classical':    { from: '#F5F0E8', to: '#8B0000', accent: '#8B0000' },
  'Pop':          { from: '#FF69B4', to: '#1a0010', accent: '#FF69B4' },
  'Latin':        { from: '#D2143A', to: '#F3E5AB', accent: '#E8883A' },
  'Hip-Hop':      { from: '#0A0A0A', to: '#7777AA', accent: '#8888BB' },
  'Electronic':   { from: '#000814', to: '#00CCFF', accent: '#00AADD' },
  'R&B':          { from: '#2A001A', to: '#EAD2D2', accent: '#CC6688' },
  'Arabesque':    { from: '#00111A', to: '#FFAA00', accent: '#FFAA00' },
  'Country':      { from: '#332200', to: '#FFBF00', accent: '#FFBF00' },
  'Rock':         { from: '#1A0000', to: '#CC2222', accent: '#CC2222' },
  'Indie':        { from: '#0A1020', to: '#8899BB', accent: '#7788AA' },
  'Soul':         { from: '#2A0A00', to: '#FF8C44', accent: '#FF8C44' },
  'Türkçe Pop':   { from: '#1A0030', to: '#CC44FF', accent: '#AA33DD' },
  'Turkish Music':{ from: '#1A1000', to: '#DD9900', accent: '#CC8800' },
}

function getGenreColor(genre: string): { from: string; to: string; accent: string } {
  // Case-insensitive, partial match
  const key = Object.keys(GENRE_COLORS).find(
    (k) => genre.toLowerCase().includes(k.toLowerCase()) || k.toLowerCase().includes(genre.toLowerCase())
  )
  return key
    ? GENRE_COLORS[key]!
    : { from: 'var(--color-accent)', to: 'var(--color-bg-elevated)', accent: 'var(--color-accent)' }
}

const ERA_PLACEHOLDER_YEARS = ['2020', '2021', '2022', '2023', '2024', '2025'] as const

export default async function TastePage() {
  const user = await requireAuth()

  const [genre, chronotype, eraShift] = await Promise.all([
    getGenreDistribution(user.id),
    getChronotype(user.id),
    getEraShift(user.id),
  ])

  const maxBarCount = chronotype.available
    ? Math.max(...chronotype.hourlyData.map((h) => h.play_count), 1)
    : 1

  // Compute era genre gradient stops
  const eraGenreStops = eraShift.available && eraShift.years.length > 0
    ? eraShift.years.map((y) => {
        const g = y.top_genre ?? ''
        return getGenreColor(g).accent
      })
    : []

  const eraGradientCss = eraGenreStops.length > 1
    ? `linear-gradient(to right, ${eraGenreStops.join(', ')})`
    : `linear-gradient(to right, var(--color-accent), var(--color-accent-hover))`

  // Most recent year for highlight
  const mostRecentYear = eraShift.available && eraShift.years.length > 0
    ? eraShift.years[eraShift.years.length - 1]?.year
    : null

  return (
    <>
      {/* ── Hero ── */}
      <section className={styles.hero} aria-label="Müzikal kimlik giriş">
        <span className={styles.heroEyebrow}>Müzikal Kimlik</span>
        <h1 className={styles.heroHeadingGhost}>
          {chronotype.available
            ? `Sen bir ${chronotype.label}sin`
            : 'Sen nasıl birini dinlersin?'}
        </h1>
        <p className={styles.heroBody}>
          {chronotype.available
            ? `Dinleme alışkanlıkların müzikal kimliğini ortaya koyuyor.`
            : 'Export yüklediğinde müzikal örüntülerin burada çizilecek.'}
        </p>
      </section>

      {/* ── Chronotype — cinematic hero ── */}
      <section aria-label="Kronotype analizi">
        <span className={styles.sectionEyebrow}>Kronotype</span>

        <div className={styles.chronoHero}>
          <div className={styles.chronoHeroTop}>
            <div className={styles.chronoHeroLeft}>
              <p className={styles.chronoHeroType} aria-label="Kronotype etiketi">
                {chronotype.available ? chronotype.label : '---'}
              </p>
              {chronotype.available && (
                <span className={styles.chronoHeroPeak}>
                  Zirve saat {chronotype.peakHourLabel}
                </span>
              )}
            </div>

            {chronotype.available && (() => {
              const peakEntry = chronotype.hourlyData.find(
                (h) => h.hour === chronotype.peakHour
              )
              return (
                <div className={styles.chronoHeroRight}>
                  <span className={styles.chronoHeroStatVal}>
                    {peakEntry?.play_count.toLocaleString('tr-TR') ?? '—'}
                  </span>
                  <span className={styles.chronoHeroStat}>o saatte dinleme</span>
                </div>
              )
            })()}
          </div>

          {/* 24-bar strip */}
          <div
            className={styles.chronoBars}
            role="img"
            aria-label="Saatlik dinleme yoğunluğu"
          >
            {chronotype.available
              ? chronotype.hourlyData.map(({ hour, play_count }) => (
                  <div
                    key={hour}
                    className={[
                      styles.chronoBar,
                      hour === chronotype.peakHour ? styles.chronoBarAccent : '',
                    ].filter(Boolean).join(' ')}
                    style={{
                      height: `${Math.max(4, Math.round((play_count / maxBarCount) * 100))}%`,
                    }}
                    aria-hidden="true"
                  />
                ))
              : Array.from({ length: 24 }, (_, i) => (
                  <div
                    key={i}
                    className={styles.chronoBar}
                    style={{ height: '8%' }}
                    aria-hidden="true"
                  />
                ))}
          </div>
          <div className={styles.chronoBarHours}>
            {['00:00', '06:00', '12:00', '18:00', '23:00'].map((h) => (
              <span key={h} className={styles.chronoBarHourLabel}>{h}</span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Genre map ── */}
      <section className={styles.section} aria-label="Tür haritası">
        <span className={styles.sectionEyebrow}>Tür Haritası</span>

        <div className={styles.genreGrid} role="list">
          {genre.available && genre.genres.length > 0
            ? genre.genres.map(({ genre: genreName, percentage }) => {
                const colors = getGenreColor(genreName)
                return (
                  <div
                    key={genreName}
                    className={styles.genreTile}
                    role="listitem"
                    style={{ '--genre-color': colors.accent } as React.CSSProperties}
                  >
                    <div className={styles.genreTileContent}>
                      <div className={styles.genreTileTop}>
                        <span className={styles.genreName}>{genreName}</span>
                        <span className={styles.genrePercent}>{percentage.toFixed(1)}%</span>
                      </div>
                      <div
                        className={styles.genreBar}
                        style={{ width: `${Math.min(100, percentage * 2)}%` }}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                )
              })
            : Array.from({ length: 6 }, (_, i) => (
                <div key={i} className={styles.genreTile} role="listitem">
                  <div className={styles.genreTileContent}>
                    <div className={styles.genreTileTop}>
                      <span className={styles.genreName} aria-label="Tür bekleniyor">---</span>
                      <span className={styles.genrePercent}>0%</span>
                    </div>
                  </div>
                </div>
              ))}
        </div>
      </section>

      {/* ── Best of Year (replaces Sadık Sanatçılar) ── */}
      <section className={styles.section} aria-label="Yılın en iyileri">
        <span className={styles.sectionEyebrow}>Yılın En İyileri</span>

        <ol className={styles.artistList}>
          {eraShift.available && eraShift.years.length > 0
            ? eraShift.years.map(({ year, top_artist, top_genre }) => (
                <li key={year} className={styles.artistRow}>
                  <span className={styles.artistRank} aria-label={`${year}`}>
                    {year}
                  </span>
                  <span className={styles.artistName}>{top_artist}</span>
                  <span className={styles.artistStreak}>
                    {top_genre ?? '—'}
                  </span>
                </li>
              ))
            : ERA_PLACEHOLDER_YEARS.map((year) => (
                <li key={year} className={styles.artistRow}>
                  <span className={styles.artistRank}>{year}</span>
                  <span className={styles.artistName} aria-label="Veri bekleniyor">---</span>
                  <span className={styles.artistStreak}>Export yüklediğinde görünecek</span>
                </li>
              ))}
        </ol>
      </section>

      {/* ── Dönemsel Değişim — genre gradient ── */}
      <section className={styles.section} aria-label="Dönemsel değişim">
        <span className={styles.sectionEyebrow}>Dönemsel Değişim</span>

        {eraShift.available && eraShift.years.length > 0 && (
          <div className={styles.eraGradientBand}>
            <div
              className={styles.eraGradientFill}
              style={{ background: eraGradientCss, opacity: 0.7 }}
              aria-hidden="true"
            />
          </div>
        )}

        <div className={styles.eraTimeline}>
          <div className={styles.eraLineTrack} aria-hidden="true" />
          <div className={styles.eraYears} role="list">
            {eraShift.available && eraShift.years.length > 0
              ? eraShift.years.map(({ year, top_artist, top_genre }) => {
                  const isRecent = year === mostRecentYear
                  const genreColor = getGenreColor(top_genre ?? '')
                  return (
                    <div
                      key={year}
                      className={styles.eraYearItem}
                      role="listitem"
                      title={`${year}: ${top_artist}${top_genre ? ` · ${top_genre}` : ''}`}
                    >
                      <div
                        className={[
                          styles.eraYearPill,
                          isRecent ? styles.eraYearPillAccent : '',
                        ].filter(Boolean).join(' ')}
                        style={top_genre
                          ? ({ '--era-color': genreColor.accent } as React.CSSProperties)
                          : undefined
                        }
                      >
                        <div
                          className={[
                            styles.eraDot,
                            isRecent ? styles.eraDotAccent : '',
                          ].filter(Boolean).join(' ')}
                          aria-hidden="true"
                        />
                        <span
                          className={[
                            styles.eraYear,
                            isRecent ? styles.eraYearAccent : '',
                          ].filter(Boolean).join(' ')}
                        >
                          {year}
                        </span>
                        <span className={styles.eraArtistName} title={top_artist}>
                          {top_artist.length > 8 ? `${top_artist.slice(0, 7)}…` : top_artist}
                        </span>
                      </div>
                    </div>
                  )
                })
              : ERA_PLACEHOLDER_YEARS.map((year) => (
                  <div
                    key={year}
                    className={styles.eraYearItem}
                    role="listitem"
                  >
                    <div className={styles.eraYearPill}>
                      <div className={styles.eraDot} aria-hidden="true" />
                      <span className={styles.eraYear}>{year}</span>
                    </div>
                  </div>
                ))}
          </div>
        </div>

        <p className={styles.eraBody}>
          {eraShift.available && eraShift.years.length > 0
            ? eraShift.years
                .map(({ year, top_genre }) => `${year}: ${top_genre ?? '—'}`)
                .join(' → ')
            : 'Export yüklediğinde dinleme dönemlerin burada görünecek.'}
        </p>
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
          href="/data"
          className={styles.ctaButton}
          aria-label="Veri sayfasına git"
        >
          Export yükle
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true">
            <path d="M2.5 7h9M9 4l3 3-3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
    </>
  )
}
