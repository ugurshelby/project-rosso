import { GenreGeometryField } from '../genre-geometry-field'
import { StaticArtBackground } from '../yearly/static-art-background'
import { getGenreColor } from '@/lib/genre-colors'
import styles from '../story-deck.module.css'
import type { RecapGenre } from '@/lib/recap/read'

interface GenreIdentityCardProps {
  periodLabel: string
  genreDistribution: RecapGenre[]
  /** payload.dominant_genre_share (0–1). Yoksa dağılımdan hesaplanır. */
  dominantShare?: number | null
  /** Kartın arka plan paleti için tür (tür→palet sırası, plan §6.1) — kartın
   * KENDİ içerik başlığındaki (genreDistribution[0]) türden farklı olabilir. */
  dominantGenre?: string | null
  /** Verilirse tür-bazlı SVG yerine sabit sanat eseri kullanılır (yıllık
   * recap v2, spec §D: statue-rainbow-prism). Aylık kartlarda kullanılmaz. */
  staticArtFile?: string
  index: number
  total: number
}

/**
 * Kart 04 — Tür Kimliği. Swiss düzen (recap-redesign-spec).
 *
 * 2026-07-14 revizyonu (plan §6.5): "1/N" / "her N şarkıdan biri" ifadesi
 * kaldırıldı — kaç tür dinlediğin (çeşitlilik) hero olarak öne çıktı, oran
 * artık mono lejant (Gemini önerisi, plan §0 Karar #15) olarak ikincil.
 * Hero + bar bloğu tek kompozisyon hissi versin diye yakınlaştırıldı.
 */
export function GenreIdentityCard({
  periodLabel,
  genreDistribution,
  dominantShare,
  dominantGenre,
  staticArtFile,
  index,
  total,
}: GenreIdentityCardProps) {
  const dominant = genreDistribution[0] ?? null
  const totalWeight = genreDistribution.reduce((sum, g) => sum + g.weight, 0)

  const share =
    dominantShare ??
    (dominant && totalWeight > 0 ? dominant.weight / totalWeight : null)
  const pct = share !== null && share !== undefined ? Math.round(share * 100) : null

  const bars = genreDistribution.slice(0, 5)

  return (
    <div className={styles.cardShell}>
      {staticArtFile ? (
        <StaticArtBackground file={staticArtFile} alt="Genre Identity" dim />
      ) : (
        <GenreGeometryField genre={dominantGenre ?? dominant?.genre ?? null} variant="genre" />
      )}
      <div className={styles.cardContent}>
        <div className={styles.genreGrid}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · BASKIN TÜR</span>

          <div className={styles.genreHeroWrap}>
            {pct !== null && dominant && (
              <span className={styles.genreSharePill}>
                %{pct} <span className={styles.genreShareContext}>· {dominant.genre} dinledin</span>
              </span>
            )}
            <div className={styles.genreName} style={dominant ? { color: getGenreColor(dominant.genre) } : undefined}>
              {dominant?.genre ?? 'henüz belirsiz'}
            </div>
            <p className={styles.genreVarietyText}>
              {genreDistribution.length} farklı tür dinledin
            </p>
          </div>

          {bars.length > 1 && totalWeight > 0 && (
            <div className={styles.genreBars}>
              {bars.map((g, i) => {
                const gPct = Math.round((g.weight / totalWeight) * 100)
                const color = getGenreColor(g.genre)
                return (
                  <div
                    className={`${styles.genreBarRow} ${i === 0 ? styles.genreBarRowDominant : ''}`}
                    key={g.genre}
                  >
                    <div>
                      <div className={styles.genreBarLabel} style={{ color }}>
                        {g.genre}
                      </div>
                      <div className={styles.genreBarTrack}>
                        <div
                          className={styles.genreBarFill}
                          style={{ width: `${Math.max(2, gPct)}%`, background: color }}
                        />
                      </div>
                    </div>
                    <span className={styles.genreBarPct}>%{gPct}</span>
                  </div>
                )
              })}
            </div>
          )}

          {/* FAZ R2.1 (2026-07-20): "// dominant_genre: pop · ratio: 0.32"
              satırı KALDIRILDI. "Veri laboratuvarı kimliği" gerekçesiyle
              eklenmişti ama sonuç bir estetik değil, sızmış bir geliştirici
              notuydu: canlıda ham değişken adı ve kod yorumu sözdizimi
              kullanıcıya gösteriliyordu. Aynı oran zaten hemen üstteki
              pill'de ("%32 · pop dinledin") insan diliyle sunuluyor —
              bu satır tekrar + gürültüydü. */}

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
