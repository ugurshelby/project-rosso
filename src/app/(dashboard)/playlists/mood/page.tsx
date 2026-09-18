import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { phaseGuard } from '@/lib/phase/guard'
import { ROSSO_PICKS, DAILY_PICKS } from '@/lib/analytics/mood'
import { getYearSummaries } from '@/lib/analytics/year-pkg'
import { PlaylistCard, type PlaylistCardData } from '@/components/playlists/playlist-card'
import { MoodCover } from '@/components/mood/mood-cover'
import { CatalogHero } from '@/components/mood/catalog-hero'
import { YearCard } from '@/components/mood/year-card'
import playlistStyles from '@/components/playlists/playlists.module.css'
import styles from '@/components/mood/mood.module.css'
import type { MoodDef } from '@/lib/analytics/mood'

export const metadata: Metadata = {
  title: 'Anlar',
}

function toCardData(m: MoodDef): PlaylistCardData {
  return {
    id: m.key,
    name: m.title,
    platform: 'spotify',
    // null → sayı satırı basılmaz; yerine mood'un kimliği (tagline) gelir.
    track_count: null,
    subtitle: m.tagline,
    cover_url: null,
    synced_at: null,
    coverNode: <MoodCover moodKey={m.key} className={playlistStyles.coverImg} />,
  }
}

/**
 * Katalog sayfası (2026-09-18 yeniden kurgu): Hero → Rosso's Picks (7) →
 * Your Years (dinamik) → Daily Picks (5). Eski tek-ızgara yapısı üç section'a
 * bölündü — mimari aynı (her kart hâlâ `PlaylistCard`), yalnız gruplama ve
 * hero değişti. Your Years ayrı bir kart tipi kullanıyor (`YearCard`) çünkü
 * kapak görseli zaten yıl sayısını içeriyor.
 */
export default async function MoodPage() {
  const user = await requireAuth()

  // P0.3 faz kilidi: veri yoksa boş ekran değil, açıklayıcı durum.
  const locked = await phaseGuard(user.id, 'canSeeMood', 'Anlar', 3)
  if (locked) return locked

  const years = await getYearSummaries(user.id)

  return (
    <div className={styles.page}>
      <CatalogHero />

      <section aria-label="Rosso's Picks" className={styles.section}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>ROSSO&apos;S PICKS</p>
          <h2 className={styles.sectionTitle}>Made for every mood you live in</h2>
        </header>
        <div className={`${playlistStyles.grid} ${styles.rossoPicksGrid}`} aria-label="Rosso's Picks grid">
          {ROSSO_PICKS.map((m) => (
            <PlaylistCard key={m.key} playlist={toCardData(m)} href={`/playlists/mood/${m.key}`} compact />
          ))}
        </div>
      </section>

      {years.length > 0 && (
        <section aria-label="Your Years" className={styles.section}>
          <header className={styles.sectionHeader}>
            <p className={styles.eyebrow}>YOUR YEARS</p>
            <h2 className={styles.sectionTitle}>Every year, archived</h2>
          </header>
          <div className={`${playlistStyles.grid} ${styles.yearsGrid}`} aria-label="Your Years grid">
            {years.map((y) => (
              <YearCard key={y.year} year={y.year} coverUrl={y.coverUrl} />
            ))}
          </div>
        </section>
      )}

      <section aria-label="Daily Picks" className={styles.section}>
        <header className={styles.sectionHeader}>
          <p className={styles.eyebrow}>DAILY PICKS</p>
          <h2 className={styles.sectionTitle}>Built fresh, every day</h2>
        </header>
        <div className={playlistStyles.grid} aria-label="Daily Picks grid">
          {DAILY_PICKS.map((m) => (
            <PlaylistCard key={m.key} playlist={toCardData(m)} href={`/playlists/mood/${m.key}`} compact />
          ))}
        </div>
      </section>
    </div>
  )
}
