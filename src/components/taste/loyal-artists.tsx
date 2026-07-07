import { Mic2 } from 'lucide-react'
import type { LoyalArtist } from '@/lib/analytics/identity'
import { CoverArt } from '@/components/media/cover-art'
import styles from './loyal-artists.module.css'

interface LoyalArtistsProps {
  artists: LoyalArtist[]
}

function formatMs(ms: number): string {
  const hours = Math.floor(ms / 3_600_000)
  if (hours >= 1) return `${hours} sa`
  const mins = Math.floor(ms / 60_000)
  return `${mins} dk`
}

export function LoyalArtists({ artists }: LoyalArtistsProps) {
  return (
    <section className={styles.section} aria-label="Sadık sanatçılar">
      <span className={styles.eyebrow}>Sadık Sanatçılar</span>
      <p className={styles.subtitle}>Yıllar geçse de yanında kalanlar.</p>
      {artists.length > 0 ? (
        <ol className={styles.list}>
          {artists.map(({ artist_name, play_count, total_ms, years_active, distinct_years }, i) => (
            <li key={artist_name} className={styles.row}>
              <span className={styles.rank} aria-label={`${i + 1}. sıra`}>
                {String(i + 1).padStart(2, '0')}
              </span>
              <CoverArt
                kind="artist"
                id={artist_name}
                size={44}
                rounded
                alt=""
                fallback={<Mic2 size={18} strokeWidth={1.5} />}
              />
              <div className={styles.info}>
                <span className={styles.name}>{artist_name}</span>
                <span className={styles.years}>
                  {years_active} · {distinct_years} yıl
                </span>
              </div>
              <span className={styles.playCount} aria-label={`${distinct_years} farklı yıl, ${play_count} dinleme, ${formatMs(total_ms)}`}>
                {play_count.toLocaleString('tr-TR')} · {formatMs(total_ms)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className={styles.empty}>Export yüklediğinde sadık sanatçıların burada görünecek.</p>
      )}
    </section>
  )
}
