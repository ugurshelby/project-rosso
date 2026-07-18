import { GenreGeometryField } from '../genre-geometry-field'
import { FiveUpPodium, type FiveUpPodiumItem } from '../five-up-podium'
import styles from '../story-deck.module.css'
import type { RecapTopTrack } from '@/lib/recap/read'

interface TopSongsCardProps {
  periodLabel: string
  topTracks: RecapTopTrack[]
  dominantGenre: string | null
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 4 — Top Songs (spec §B.4). Aylık Top kartındaki podyum
 * deseninin AYRI bir kartı — spec Top Songs/Top Artists'i iki farklı numaralı
 * kart olarak listeliyor ("her kart tek fikir taşır" ilkesi).
 *
 * 2026-07-18 (Efendim: "ilk 5 şarkının tamamında albüm kapağı yer almalı,
 * hiçbir şarkı yalnızca metin olarak gösterilmemeli") — FiveUpPodium ortak
 * bileşeni kullanılır, 4-5. sıra artık görselli.
 */
export function TopSongsCard({ periodLabel, topTracks, dominantGenre, index, total }: TopSongsCardProps) {
  const items: FiveUpPodiumItem[] = topTracks.slice(0, 5).map((t) => ({
    id: t.track_id ?? '',
    kind: 'track',
    rank: t.rank,
    title: t.title ?? '—',
    subtitle: t.artist ?? undefined,
  }))

  return (
    <div className={styles.cardShell}>
      <GenreGeometryField genre={dominantGenre} variant="top" />
      <div className={styles.cardContent}>
        <div className={styles.topGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · YILIN ŞARKILARI</span>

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
