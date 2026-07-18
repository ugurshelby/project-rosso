import { Disc3, Mic2 } from 'lucide-react'
import { CoverArt } from '@/components/media/cover-art'
import styles from './story-deck.module.css'
import fiveUpStyles from './five-up-podium.module.css'

export interface FiveUpPodiumItem {
  /** track_id veya sanatçı adı — CoverArt key. */
  id: string
  kind: 'track' | 'artist'
  rank: number
  title: string
  subtitle?: string
}

interface FiveUpPodiumProps {
  items: FiveUpPodiumItem[]
}

/**
 * 5 öğeli eşit-değer podyum — Yılın Şarkıları + Yılın Sanatçıları ortak
 * bileşeni (Efendim, 2026-07-18: "aynı tasarım sistemini paylaşmalı, tek
 * fark içerik"). Üstte mevcut 3'lü podyum deseni korunur; 4-5. sıra artık
 * metin listesi değil, kare görselli kart — hiçbir öğe yalnızca isim
 * olarak kalmaz.
 */
export function FiveUpPodium({ items }: FiveUpPodiumProps) {
  const [first, second, third, ...restAll] = items
  const rest = restAll.slice(0, 2)

  return (
    <>
      {first && (
        <div className={styles.topPodium}>
          {second && (
            <div className={styles.topPodiumSide}>
              <CoverArt
                kind={second.kind}
                id={second.id}
                size={96}
                alt=""
                className={styles.topPodiumCoverSide}
                fallback={
                  second.kind === 'track' ? (
                    <Disc3 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  ) : (
                    <Mic2 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  )
                }
              />
              <span className={styles.topPodiumRank}>#2</span>
              <span className={styles.topPodiumTitle}>{second.title}</span>
              {second.subtitle && <span className={styles.topPodiumArtist}>{second.subtitle}</span>}
            </div>
          )}

          <div className={styles.topPodiumCenter}>
            <CoverArt
              kind={first.kind}
              id={first.id}
              size={160}
              alt=""
              className={styles.topPodiumCoverCenter}
              fallback={
                first.kind === 'track' ? (
                  <Disc3 size={40} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                ) : (
                  <Mic2 size={40} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                )
              }
            />
            <span className={styles.topPodiumRankCenter}>#1</span>
            <span className={styles.topPodiumTitleCenter}>{first.title}</span>
            {first.subtitle && <span className={styles.topPodiumArtist}>{first.subtitle}</span>}
          </div>

          {third && (
            <div className={styles.topPodiumSide}>
              <CoverArt
                kind={third.kind}
                id={third.id}
                size={96}
                alt=""
                className={styles.topPodiumCoverSide}
                fallback={
                  third.kind === 'track' ? (
                    <Disc3 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  ) : (
                    <Mic2 size={24} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  )
                }
              />
              <span className={styles.topPodiumRank}>#3</span>
              <span className={styles.topPodiumTitle}>{third.title}</span>
              {third.subtitle && <span className={styles.topPodiumArtist}>{third.subtitle}</span>}
            </div>
          )}
        </div>
      )}

      {rest.length > 0 && (
        <div className={fiveUpStyles.restRow}>
          {rest.map((item) => (
            <div className={`${fiveUpStyles.restItem} ${styles.glass}`} key={item.id || item.rank}>
              <CoverArt
                kind={item.kind}
                id={item.id}
                size={64}
                alt=""
                className={fiveUpStyles.restCover}
                fallback={
                  item.kind === 'track' ? (
                    <Disc3 size={18} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  ) : (
                    <Mic2 size={18} strokeWidth={1} color="rgba(255,255,255,0.5)" />
                  )
                }
              />
              <div className={fiveUpStyles.restText}>
                <span className={fiveUpStyles.restRank}>{String(item.rank).padStart(2, '0')}</span>
                <span className={fiveUpStyles.restTitle}>{item.title}</span>
                {item.subtitle && <span className={fiveUpStyles.restSubtitle}>{item.subtitle}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
