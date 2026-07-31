import styles from '@/app/(marketing)/marketing.module.css'

// Bu kelimeler rosso-recap-module.md §4'teki "Persona Motoru & Karakterizasyon
// Matrisi" tablosundan geliyor — jenerik bir "features" şeridi değil, Rosso'nun
// persona motorunun gerçek çıktıları. Yeni sinyal kombinasyonu eklendikçe (§4
// tablosu genişledikçe) buraya da eklenmeli; tek doğru kaynak §4'tür.
const IDENTITY_WORDS = [
  'Gece Kuşu',
  'Şafak Dinleyicisi',
  'Erken Keşifçi',
  'Sadık Küratör',
  'Gezgin Dinleyici',
  'Uykusuz Indie Ayı',
  'Sürpriz Kombinasyon',
  'Odaklı Dinleyici',
  'Eklektik Ruh',
  'Arşiv Bekçisi',
  'Keşif Modunda',
] as const

// İki kopya art arda — CSS animasyonu -50% kaydığında dikişsiz döngüye giriyor.
const LOOP = [...IDENTITY_WORDS, ...IDENTITY_WORDS]

const MARQUEE_TONES = ['rose', 'violet', 'wine', 'silver'] as const

export function IdentityMarquee() {
  return (
    <div className={styles.marqueeWrap}>
      <span className="sr-only">
        Rosso&apos;nun gösterdiği dinleme profili örnekleri:{' '}
        {IDENTITY_WORDS.join(', ')}.
      </span>
      <div className={styles.marqueeTrack} aria-hidden="true">
        {LOOP.map((word, i) => {
          const tone = MARQUEE_TONES[i % MARQUEE_TONES.length]
          return (
            <span
              key={`${word}-${i}`}
              className={`${styles.marqueeItem} ${styles[`marqueeTone${tone}`]}`}
            >
              {word}
              <span className={styles.marqueeDot} aria-hidden />
            </span>
          )
        })}
      </div>
    </div>
  )
}
