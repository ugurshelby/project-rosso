import { GenreGeometryField } from '../genre-geometry-field'
import { FiveUpPodium, type FiveUpPodiumItem } from '../five-up-podium'
import styles from '../story-deck.module.css'
import type { RecapTopArtist } from '@/lib/recap/read'

interface TopArtistsCardProps {
  periodLabel: string
  topArtists: RecapTopArtist[]
  dominantGenre: string | null
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 5 — Top Artists (spec §B.5).
 *
 * 2026-07-18 (Efendim: "bu ekran ile Yılın Şarkıları ekranı AYNI tasarım
 * sistemini paylaşmalıdır... tek fark içerik") — aynı FiveUpPodium bileşeni
 * kullanılır, garanti edilen tutarlılık; eski 3'lü bento sırası kaldırıldı.
 */
export function TopArtistsCard({ periodLabel, topArtists, dominantGenre, index, total }: TopArtistsCardProps) {
  const items: FiveUpPodiumItem[] = topArtists.slice(0, 5).map((a) => ({
    id: a.name ?? '',
    kind: 'artist',
    rank: a.rank,
    title: a.name ?? '—',
  }))

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="top" />
      <div className={styles.cardContent}>
        <div className={styles.topGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · YILIN SANATÇILARI</span>

          <FiveUpPodium items={items} />

          <div className={styles.cardFooter}>
            <span className={styles.rossoMark}>ROSSO</span>
            <span className={styles.srcBadge}>
              {String(index + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
