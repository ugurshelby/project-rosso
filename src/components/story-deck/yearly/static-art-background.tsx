import Image from 'next/image'
import styles from '../story-deck.module.css'

interface StaticArtBackgroundProps {
  /** public/vibe-cards-extra/{file}.webp dosya adı (uzantısız). */
  file: string
  alt: string
}

/**
 * Yıllık recap kartlarının sabit sanatsal arka planı (2026-07-14 Efendim
 * kararı — her görsel yalnızca TEK bir kart ailesine ait, tekrar yok).
 * GenreGeometryField'in (aylık kartlar, tür-bazlı SVG) yıllık karşılığı —
 * burada gradyan yerine gerçek WebP sanat eseri + koyu overlay (metin kontrastı).
 */
export function StaticArtBackground({ file, alt }: StaticArtBackgroundProps) {
  return (
    <div className={styles.geoField} aria-hidden="true">
      <Image
        src={`/vibe-cards-extra/${file}.webp`}
        alt={alt}
        fill
        style={{ objectFit: 'cover' }}
        sizes="(min-width: 768px) 440px, 100vw"
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.75) 100%)',
        }}
      />
    </div>
  )
}
