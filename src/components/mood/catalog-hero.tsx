import styles from './mood.module.css'

/**
 * Katalog sayfası hero'su — 2026-09-18 yeniden kurgu. `MoodHero`'dan farklı:
 * bu bir LİSTE sayfası hero'su (tekil playlist hero'su değil), sayfanın
 * anlamını net veriyor: "Rosso'nun kişiye özel müzik küratörlüğü".
 *
 * Arka plan kolajı statik `.webp`'lerin CSS `background-image` katmanlaması
 * — runtime sunucu işi gerektirmez (mevcut vibe-card görsel dilinden 3 tanesi).
 */
export function CatalogHero() {
  return (
    <header className={styles.catalogHero}>
      <div className={styles.catalogHeroBackdrop} aria-hidden />
      <div className={styles.catalogHeroContent}>
        <p className={styles.eyebrow}>THE CATALOG</p>
        <h1 className={styles.catalogTitle}>Music, curated for exactly you</h1>
        <p className={styles.catalogSubtitle}>
          Playlists built from your own listening — the moments you live in, the years
          behind you, and the day ahead. Nothing here is generic; every list is drawn
          from your data alone.
        </p>
      </div>
    </header>
  )
}
