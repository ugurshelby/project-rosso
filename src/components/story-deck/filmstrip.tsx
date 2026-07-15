import styles from './story-deck.module.css'

/**
 * Masaüstü "bento poster" filmstrip'i (2026-07-15, plan §6.0/§0 Karar #7).
 *
 * Story-deck mobilde tam odaklı kart-kart akışını korur — masaüstünde bu
 * akışın YANINA küçük bir önizleme şeridi eklenir: tüm kartlar küçültülmüş
 * halde görünür, tıklanınca o karta atlanır. Kartın kendisi (380px doğal
 * boyut) CSS transform:scale ile küçültülür — ayrı bir "mini kart" bileşeni
 * icat etmeye gerek yok, container query'ler (cqw) orantıyı bozmaz.
 *
 * Yalnızca `min-width: 1024px`de görünür (CSS), altında `display:none`.
 */
interface FilmstripProps {
  cards: React.ReactNode[]
  labels: string[]
  activeIndex: number
  onSelect: (index: number) => void
}

export function Filmstrip({ cards, labels, activeIndex, onSelect }: FilmstripProps) {
  return (
    <div className={styles.filmstrip} aria-label="Kart önizlemeleri">
      {cards.map((card, i) => (
        <button
          key={i}
          type="button"
          className={`${styles.filmstripItem} ${i === activeIndex ? styles.filmstripItemOn : ''}`}
          onClick={() => onSelect(i)}
          aria-label={`${labels[i] ?? `Kart ${i + 1}`} kartına git`}
          aria-current={i === activeIndex ? 'true' : undefined}
        >
          <div className={styles.filmstripCardWrap}>{card}</div>
          <span className={styles.filmstripLabel}>{labels[i] ?? i + 1}</span>
        </button>
      ))}
    </div>
  )
}
