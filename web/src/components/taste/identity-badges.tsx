'use client'

import Image from 'next/image'
import {
  getIdentityWordMeaning,
  displayIdentityWord,
  type IdentityAxis,
} from '@/lib/taste/identity-word-meanings'
import { useT } from '@/lib/i18n/provider'
import type { Translator } from '@/lib/i18n/translate'
import styles from './identity-badges.module.css'

interface IdentityBadgesProps {
  words: string[]
}

const FALLBACK_ART_SLUG = 'statue-rainbow-prism'

function getAxisLabel(axis: IdentityAxis | undefined, t: Translator['t']) {
  switch (axis) {
    case 'Behavior':
      return t('taste.identityBadges.axis.behavior')
    case 'Bond':
      return t('taste.identityBadges.axis.bond')
    case 'Ritual':
      return t('taste.identityBadges.axis.ritual')
    default:
      return t('taste.identityBadges.axis.identity')
  }
}

/**
 * Musical Identity System — 3 Core Axes.
 *
 * Açılır-kapanır modal, açıklama paragrafı veya ikincil karmaşa yok:
 * her eksen benzersiz bir Vibe Card görseli + eksen etiketi + tek bakışta
 * anlaşılan net bir dinleyici karakteriyle sunulur.
 */
export function IdentityBadges({ words }: IdentityBadgesProps) {
  const { t } = useT()

  if (!words || words.length === 0) return null

  return (
    <section className={styles.section} aria-label={t('taste.identityBadges.ariaLabel')}>
      <header className={styles.header}>
        <span className={styles.eyebrow}>{t('taste.identityBadges.eyebrow')}</span>
        <span className={styles.eyebrowDot} aria-hidden />
        <span className={styles.eyebrowTag}>{t('taste.identityBadges.eyebrowTag')}</span>
      </header>

      <ul className={styles.grid}>
        {words.map((word) => {
          const entry = getIdentityWordMeaning(word)
          const artSlug = entry?.vibeArtSlug ?? FALLBACK_ART_SLUG
          const axisLabel = getAxisLabel(entry?.axis, t)
          const characterName = entry
            ? t(`taste.identityBadges.characters.${entry.characterKey}` as Parameters<typeof t>[0])
            : displayIdentityWord(word)

          return (
            <li key={word} className={styles.item}>
              <article className={styles.card}>
                <div className={styles.artWrap}>
                  <Image
                    src={`/vibe-cards/${artSlug}.webp`}
                    alt=""
                    width={84}
                    height={84}
                    className={styles.artGlow}
                    aria-hidden
                  />
                  <div className={styles.artFrame}>
                    <Image
                      src={`/vibe-cards/${artSlug}.webp`}
                      alt={characterName}
                      fill
                      sizes="80px"
                      className={styles.artImg}
                    />
                  </div>
                </div>

                <div className={styles.content}>
                  <span className={styles.axisTag}>{axisLabel}</span>
                  <h3 className={styles.characterName}>{characterName}</h3>
                </div>
              </article>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
