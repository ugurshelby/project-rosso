'use client'

import styles from './identity-hero.module.css'

export interface MusicalIdentity {
  name: string
  subtitle: string
  description: string
}

interface IdentityHeroProps {
  identity: MusicalIdentity | null
  dominantGenreColor: string
}

export function IdentityHero({ identity, dominantGenreColor }: IdentityHeroProps) {
  return (
    <section
      className={styles.hero}
      aria-label="Müzikal kimlik"
      style={{ '--identity-color': dominantGenreColor } as React.CSSProperties}
    >
      <div className={styles.heroBg} aria-hidden="true" />
      <span className={styles.eyebrow}>Müzikal Kimlik</span>
      {identity ? (
        <>
          <h1 className={styles.name}>{identity.name}</h1>
          <span className={styles.subtitle}>{identity.subtitle}</span>
          <p className={styles.description}>{identity.description}</p>
        </>
      ) : (
        <p className={styles.unavailable} aria-label="Veri bekleniyor">
          Sen nasıl birini dinlersin?
        </p>
      )}
    </section>
  )
}
