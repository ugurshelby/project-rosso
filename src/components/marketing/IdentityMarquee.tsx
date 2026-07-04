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
  'Nomad Listener',
  'Uykusuz Indie Ayı',
  'Sürpriz Kombinasyon',
  'Odaklı Dinleyici',
  'Eklektik Ruh',
  'Loyal Custodian',
  'Evergreen Aşığı',
  'Keşif Modunda',
] as const

// İki kopya art arda — CSS animasyonu -50% kaydığında dikişsiz döngüye giriyor.
const LOOP = [...IDENTITY_WORDS, ...IDENTITY_WORDS]

export function IdentityMarquee() {
  return (
    <div className={styles.marqueeWrap}>
      <span className="sr-only">
        Rosso&apos;nun ortaya çıkardığı müzikal kimlik örnekleri:{' '}
        {IDENTITY_WORDS.join(', ')}.
      </span>
      <div className={styles.marqueeTrack} aria-hidden="true">
        {LOOP.map((word, i) => (
          <span key={`${word}-${i}`} className={styles.marqueeItem}>
            {word}
            <span className={styles.marqueeDot} aria-hidden />
          </span>
        ))}
      </div>
    </div>
  )
}
