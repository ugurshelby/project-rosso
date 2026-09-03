'use client'

import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { getIdentityWordMeaning, displayIdentityWord } from '@/lib/social/identity-word-meanings'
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
    <section className={styles.section} aria-label="Musical identity">
      <span className={styles.eyebrow}>Your identity</span>
      <p className={styles.hint}>Every word has a meaning — tap to open.</p>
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
                <span className={styles.badgeWord}>{displayIdentityWord(word)}</span>
              </button>
            </li>
          )
        })}
      </ul>
      {blurb && <p className={styles.blurb}>{blurb}</p>}
      {growing && (
        <p className={styles.growing} role="status">
          Your identity deepens as the catalog is processed.
        </p>
      )}

      <Modal open={openWord !== null} onClose={() => setOpenWord(null)} title={openWord ?? ''}>
        {openWord && (() => {
          const meaning = getIdentityWordMeaning(openWord)
          return (
            <div className={styles.wordPanel}>
              {meaning && <span className={styles.wordAxis}>{meaning.axis}</span>}
              <p className={styles.wordMeaning}>
                {meaning?.meaning ?? 'This word’s meaning hasn’t been added yet.'}
              </p>
            </div>
          )
        })()}
      </Modal>
    </section>
  )
}
