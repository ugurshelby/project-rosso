import Link from 'next/link'
import { Mic2 } from 'lucide-react'
import type { LoyalArtist } from '@/lib/analytics/identity'
import { CoverArt } from '@/components/media/cover-art'
import { Marquee } from '@/components/media/marquee'
import { LockedPreview } from '@/components/ui/locked-preview'
import styles from './loyal-artists.module.css'

interface LoyalArtistsProps {
  artists: LoyalArtist[]
}

// Boş durum önizlemesi (kilitli/blur sistemi, Efendim madde 9) — gerçek
// sanatçı adı/CoverArt ağ isteği tetiklemesin diye sabit temsili satırlar.
const PREVIEW_ROWS = [
  { year: 2023, name: 'Sanatçı A', plays: '1.204 · 82 sa' },
  { year: 2024, name: 'Sanatçı B', plays: '980 · 61 sa' },
  { year: 2025, name: 'Sanatçı C', plays: '1.540 · 97 sa' },
]

function formatMs(ms: number): string {
  const hours = Math.floor(ms / 3_600_000)
  if (hours >= 1) return `${hours} sa`
  const mins = Math.floor(ms / 60_000)
  return `${mins} dk`
}

export function LoyalArtists({ artists }: LoyalArtistsProps) {
  // ≥4 sanatçıda anlamlı; azsa şerit gösterilmez.
  const marqueeItems =
    artists.length >= 4
      ? artists.map((a) => (
          <>
            <CoverArt
              kind="artist"
              id={a.artist_name}
              size={40}
              rounded
              alt=""
              fallback={<Mic2 size={16} strokeWidth={1.5} />}
            />
            <span className={styles.marqueeName}>{a.artist_name}</span>
          </>
        ))
      : []

  return (
    <section className={styles.section} aria-label="Yılın sanatçıları">
      <span className={styles.eyebrow}>Yılın Sanatçıları</span>
      <p className={styles.subtitle}>Her yıl en çok dinlediğin sanatçı — dinleme geçmişinin şampiyonları.</p>

      {/* Sonsuz kayan kapak şeridi (dekoratif — okuyucular listeyi kullanır) */}
      {marqueeItems.length > 0 && (
        <div className={styles.marqueeWrap}>
          <Marquee
            items={marqueeItems}
            keyOf={(i) => `${artists[i % artists.length]!.year}-${i}`}
            ariaLabel="Yılın sanatçıları şeridi"
          />
        </div>
      )}

      {artists.length > 0 ? (
        <ol className={styles.list}>
          {artists.map(({ year, artist_name, play_count, total_ms }) => (
            <li key={year} className={styles.row}>
              <span className={styles.rank} role="img" aria-label={`${year} yılı`}>
                {year}
              </span>
              <CoverArt
                kind="artist"
                id={artist_name}
                size={44}
                rounded
                alt={`${artist_name} — sanatçı`}
                fallback={<Mic2 size={18} strokeWidth={1.5} />}
              />
              <div className={styles.info}>
                <Link
                  href={`/artist/${encodeURIComponent(artist_name)}`}
                  className={`${styles.name} entity-link`}
                >
                  {artist_name}
                </Link>
                <span className={styles.years}>{year} yılının sanatçısı</span>
              </div>
              <span className={styles.playCount} role="img" aria-label={`${year} yılında ${play_count} dinleme, ${formatMs(total_ms)}`}>
                {play_count.toLocaleString('tr-TR')} · {formatMs(total_ms)}
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <LockedPreview label="Dinleme geçmişini yüklediğinde yılın sanatçıları burada görünecek.">
          <ol className={styles.list}>
            {PREVIEW_ROWS.map(({ year, name, plays }) => (
              <li key={year} className={styles.row}>
                <span className={styles.rank}>{year}</span>
                <span className={styles.previewAvatar} aria-hidden>
                  <Mic2 size={18} strokeWidth={1.5} />
                </span>
                <div className={styles.info}>
                  <span className={styles.name}>{name}</span>
                  <span className={styles.years}>{year} yılının sanatçısı</span>
                </div>
                <span className={styles.playCount}>{plays}</span>
              </li>
            ))}
          </ol>
        </LockedPreview>
      )}
    </section>
  )
}
