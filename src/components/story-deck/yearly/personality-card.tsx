import Image from 'next/image'
import type { PersonalityResult } from '@/lib/recap/yearly-narratives'
import { buildPersonalityExplanation } from '@/lib/recap/yearly-narratives'
import type { RecapYearPersonality } from '@/lib/recap/read'
import styles from '../story-deck.module.css'
import yearlyStyles from './yearly-cards.module.css'

interface PersonalityCardProps {
  periodLabel: string
  tags: PersonalityResult[]
  personality: RecapYearPersonality | null
  index: number
  total: number
}

/**
 * Yıllık Recap Kart 11 — Music Personality (spec §B.11). v1 kapsamı 4
 * ölçülebilir etiket (Night Owl/Explorer/Repeat Listener/Genre Hopper) —
 * Album Explorer ve Mainstream/Offbeat canlı testte veri kaynağı olmadığı
 * için (tracks.album boş, mainstream_ness NULL) v1'de gösterilmiyor.
 *
 * 2026-07-18 (Efendim: "kimlik görseli ayrı bileşen, kare formatta, sayfanın
 * üst bölümünde"; "arka plan daha fazla karartılmalı") — sanat eseri artık
 * tam-kart arka plan değil, üstte ayrı bir kare çerçeve; altında
 * glassmorphism kimlik kartı + kısa açıklama metni.
 */
export function PersonalityCard({ periodLabel, tags, personality, index, total }: PersonalityCardProps) {
  const primary = tags[0] ?? null
  const explanation = buildPersonalityExplanation(tags, personality)

  return (
    <div className={styles.cardShell} style={{ background: '#0a0810' }}>
      <div className={styles.cardContent}>
        <div className={yearlyStyles.personalityGridCentered}>
          <span className={styles.tag}>{periodLabel.toUpperCase()} · KİMLİĞİN</span>

          <div className={yearlyStyles.personalityArt}>
            <Image
              src="/vibe-cards-extra/purple-flower-red-background.webp"
              alt="Kimlik görseli"
              fill
              style={{ objectFit: 'cover' }}
              sizes="(min-width: 768px) 320px, 60vw"
            />
          </div>

          {primary ? (
            <div className={`${yearlyStyles.identityHeroCard} ${styles.glass}`}>
              <span className={yearlyStyles.identityHeroLabel}>{primary.label}</span>
              {tags.length > 1 && (
                <div className={yearlyStyles.personalityTags}>
                  {tags.slice(1).map((t) => (
                    <span className={yearlyStyles.personalityTag} key={t.tag}>
                      {t.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className={`${yearlyStyles.identityHeroCard} ${styles.glass}`}>
              <span className={yearlyStyles.identityHeroLabel}>Henüz belirsiz</span>
            </div>
          )}

          <p className={yearlyStyles.personalityExplanation}>{explanation}</p>

          <div className={styles.cardFooter} style={{ width: '100%' }}>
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
