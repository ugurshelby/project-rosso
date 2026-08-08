'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { getIdentityWordMeaning } from '@/lib/social/identity-word-meanings'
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
//
// 2026-07-17, Efendim: "üç kelime var ama ne anlama geldiklerini bilmiyorum —
// tıklayınca ritüelistik/felsefi bir anlam panelinde görmek istiyorum." Profil
// sayfasındaki aynı desen burada da kullanılır (getIdentityWordMeaning — tek
// sözlük, iki yüzey).
export function IdentityBadges({ words, blurb, coveragePct, isMature }: IdentityBadgesProps) {
  const [openWord, setOpenWord] = useState<string | null>(null)

  if (!words || words.length === 0) return null

  const growing = isMature === false && (coveragePct ?? 0) < 90

  return (
    <section className={styles.section} aria-label="Müzikal kimlik">
      <span className={styles.eyebrow}>Kimliğin</span>
      <p className={styles.hint}>Her kelimenin bir anlamı var — dokunup aç.</p>
      <ul className={styles.badges}>
        {words.map((word) => {
          const meaning = getIdentityWordMeaning(word)
          return (
            <li key={word}>
              <button
                type="button"
                className={styles.badge}
                onClick={() => setOpenWord(word)}
              >
                <span className={styles.badgeGlow} aria-hidden />
                {meaning && <span className={styles.badgeAxis}>{meaning.axis}</span>}
                <span className={styles.badgeWord}>{word}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {blurb && <p className={styles.blurb}>{blurb}</p>}
      {growing && (
        <p className={styles.growing} role="status">
          Kataloğun işlendikçe kimliğin derinleşiyor.
        </p>
      )}

      <Modal open={openWord !== null} onClose={() => setOpenWord(null)} title={openWord ?? ''}>
        {openWord && (() => {
          const meaning = getIdentityWordMeaning(openWord)
          return (
            <div className={styles.wordPanel}>
              {meaning && <span className={styles.wordAxis}>{meaning.axis}</span>}
              <p className={styles.wordMeaning}>
                {meaning?.meaning ?? 'Bu kelimenin anlamı henüz eklenmedi.'}
              </p>
            </div>
          )
        })()}
      </Modal>
    </section>
  )
}
