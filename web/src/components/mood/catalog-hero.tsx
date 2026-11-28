import { getT } from '@/lib/i18n/server'
import styles from './mood.module.css'

/**
 * Katalog sayfası hero'su — 2026-09-18 yeniden kurgu. `MoodHero`'dan farklı:
 * bu bir LİSTE sayfası hero'su (tekil playlist hero'su değil), sayfanın
 * anlamını net veriyor: "Rosso'nun kişiye özel müzik küratörlüğü".
 *
 * Arka plan kolajı statik `.webp`'lerin CSS `background-image` katmanlaması
 * — runtime sunucu işi gerektirmez (mevcut vibe-card görsel dilinden 3 tanesi).
 */
export async function CatalogHero() {
  const { t } = await getT()
  return (
    <header className={styles.catalogHero}>
      <div className={styles.catalogHeroCanvas} aria-hidden="true">
        <div className={styles.catalogOrbPrimary}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vibe-cards/stormbearer.webp"
            alt=""
            className={styles.catalogAmbientImg}
            loading="lazy"
            fetchPriority="low"
            decoding="async"
          />
        </div>
        <div className={styles.catalogOrbSecondary}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/vibe-cards/synthwave-romantic.webp"
            alt=""
            className={styles.catalogAmbientImg}
            loading="lazy"
            fetchPriority="low"
            decoding="async"
          />
        </div>
        <div className={styles.catalogVioletWash} />
        <div className={styles.catalogScrim} />
      </div>
      <div className={styles.catalogHeroContent}>
        <p className={styles.catalogEyebrow}>{t('mood.catalogHero.eyebrow').toUpperCase()}</p>
        <h1 className={styles.catalogTitle}>{t('mood.catalogHero.title')}</h1>
        <p className={styles.catalogSubtitle}>
          {t('mood.catalogHero.subtitle')}
        </p>
      </div>
    </header>
  )
}
