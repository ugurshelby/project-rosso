import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { gizlilikEpostasi } from '@/lib/iletisim'
import { yerelYol, type Dil } from '@/lib/marketing/dil'
import { SITE_IDENTITY } from '@/lib/site-identity'
import { HAKKINDA_METNI } from './hakkinda-metni'
import styles from '@/app/(marketing)/about/about.module.css'

/**
 * Hakkında sayfası — `/about` ve `/en/about`.
 *
 * Metin `hakkinda-metni.ts`te; kurucu adı, e-posta ve profil bağlantıları
 * `site-identity.ts`ten gelir. Dış bağlantılar yeni sekmede açılır ve
 * `noopener noreferrer` taşır; sekme açıldığı ekran okuyucuya da söylenir.
 */
export function HakkindaSayfasi({ dil }: { dil: Dil }) {
  const t = HAKKINDA_METNI[dil]
  const adres = gizlilikEpostasi()

  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      <Link href={yerelYol(dil, '/')} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        {t.geri}
      </Link>

      <h1 className={styles.title}>{t.baslik}</h1>
      <p className={styles.slogan}>{t.slogan}</p>
      <p className={styles.lead}>{t.giris}</p>

      <section className={styles.section} aria-labelledby="about-what">
        <h2 id="about-what" className={styles.heading}>
          {t.nedir.baslik}
        </h2>
        <p className={styles.body}>{t.nedir.govde}</p>
        <ul className={styles.liste}>
          {t.nedir.maddeler.map((madde) => (
            <li key={madde}>{madde}</li>
          ))}
        </ul>
        <p className={styles.body}>{t.nedir.kapsamNotu}</p>
      </section>

      <section className={styles.section} aria-labelledby="about-alpha">
        <h2 id="about-alpha" className={styles.heading}>
          {t.alfa.baslik}
        </h2>
        <p className={styles.body}>{t.alfa.govde}</p>
      </section>

      <section className={styles.section} aria-labelledby="about-founder">
        <h2 id="about-founder" className={styles.heading}>
          {t.kurucu.baslik}
        </h2>
        <div className={styles.founderCard}>
          <p className={styles.founderName}>{SITE_IDENTITY.founder}</p>
          <p className={styles.founderRole}>{t.kurucu.rol}</p>
          <p className={styles.body}>{t.kurucu.govde}</p>
          <ul className={styles.profileLinks} aria-label={t.kurucu.profilEtiketi}>
            <li>
              <a
                href={SITE_IDENTITY.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.profileLink}
              >
                {t.kurucu.linkedin}
                <span className="sr-only"> {t.kurucu.yeniSekme}</span>
              </a>
            </li>
            <li>
              <a
                href={SITE_IDENTITY.github}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.profileLink}
              >
                {t.kurucu.github}
                <span className="sr-only"> {t.kurucu.yeniSekme}</span>
              </a>
            </li>
          </ul>
        </div>
      </section>

      <section className={styles.section} aria-labelledby="about-contact">
        <h2 id="about-contact" className={styles.heading}>
          {t.iletisim.baslik}
        </h2>
        <address className={styles.address}>
          <p className={styles.body}>
            {t.iletisim.epostaliOnce}
            <a href={`mailto:${adres}`} className={styles.link}>
              {adres}
            </a>
            {t.iletisim.epostaliSonra}
          </p>
        </address>
      </section>

      <section className={styles.section} aria-labelledby="about-trust">
        <h2 id="about-trust" className={styles.heading}>
          {t.guven.baslik}
        </h2>
        <p className={styles.body}>{t.guven.govde}</p>
        <ul className={styles.profileLinks}>
          <li>
            <Link href={yerelYol(dil, '/privacy')} className={styles.profileLink}>
              {t.guven.gizlilik}
            </Link>
          </li>
          <li>
            <Link href={yerelYol(dil, '/terms')} className={styles.profileLink}>
              {t.guven.sartlar}
            </Link>
          </li>
        </ul>
        <p className={styles.note}>{t.guven.spotifyNotu}</p>
      </section>
    </main>
  )
}
