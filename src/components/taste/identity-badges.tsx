import styles from './identity-badges.module.css'

interface IdentityBadgesProps {
  words: string[]
  blurb?: string | null
  // Olgunluk: tür ekseni henüz açılmadıysa "büyüyen kimlik" ipucu (§1.14-C).
  coveragePct?: number
  isMature?: boolean
}

// FAZ P6.8 — Katmanlı kimlik rozetleri (§1.8, katmanlı brief).
//   Her kelime bir eksen (Davranış/İlişki/Ritüel/…). Deterministik, küratlı.
//   Tür ekseni (Zevk/Estetik) katalog/L3 gelince açılır → coverage < %90 ise ipucu.
export function IdentityBadges({ words, blurb, coveragePct, isMature }: IdentityBadgesProps) {
  if (!words || words.length === 0) return null

  const growing = isMature === false && (coveragePct ?? 0) < 90

  return (
    <section className={styles.section} aria-label="Müzikal kimlik">
      <span className={styles.eyebrow}>Kimliğin</span>
      <ul className={styles.badges}>
        {words.map((word) => (
          <li key={word} className={styles.badge}>
            {word}
          </li>
        ))}
      </ul>
      {blurb && <p className={styles.blurb}>{blurb}</p>}
      {growing && (
        <p className={styles.growing} role="status">
          Kataloğun işlendikçe kimliğin derinleşiyor.
        </p>
      )}
    </section>
  )
}
