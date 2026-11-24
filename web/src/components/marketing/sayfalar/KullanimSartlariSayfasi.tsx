import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { MarketingAtmosphere } from '@/components/marketing/MarketingAtmosphere'
import { gizlilikEpostasi } from '@/lib/iletisim'
import { yerelYol, type Dil } from '@/lib/marketing/dil'
import { KULLANIM_SARTLARI_METNI } from './kullanim-sartlari-metni'
import styles from '@/app/(marketing)/privacy/privacy.module.css'

/**
 * Kullanım şartları — `/terms` ve `/en/terms`.
 *
 * Metin `kullanim-sartlari-metni.ts`te (iki dil tek kaynak). Yerleşim,
 * gizlilik sayfasıyla AYNI stil modülünü kullanır: iki yasal metin yan yana
 * aynı görünmeli ve ikinci bir kopya CSS ayrışıp bozulmasın.
 */
export function KullanimSartlariSayfasi({ dil }: { dil: Dil }) {
  const t = KULLANIM_SARTLARI_METNI[dil]
  const adres = gizlilikEpostasi()

  return (
    <main className={`mkt-page ${styles.wrapper}`}>
      <MarketingAtmosphere />
      <Link href={yerelYol(dil, '/')} className={styles.backLink}>
        <ArrowLeft size={16} aria-hidden />
        {t.geri}
      </Link>

      <h1 className={styles.title}>{t.baslik}</h1>
      <p className={styles.guncelleme}>{t.guncelleme}</p>
      <p className={styles.lead}>{t.giris}</p>

      {t.bolumler.map((bolum) => (
        <section key={bolum.baslik} className={styles.section}>
          <h2 className={styles.heading}>{bolum.baslik}</h2>
          {bolum.govde.map((paragraf) => (
            <p key={paragraf} className={styles.body}>
              {paragraf}
            </p>
          ))}
          {bolum.maddeler && (
            <ul className={styles.liste}>
              {bolum.maddeler.map((madde) => (
                <li key={madde}>{madde}</li>
              ))}
            </ul>
          )}
          {bolum.gizlilikBagi && (
            <p className={styles.body}>
              {bolum.gizlilikBagi.once}
              <Link href={yerelYol(dil, '/privacy')} className={styles.link}>
                {bolum.gizlilikBagi.link}
              </Link>
              {bolum.gizlilikBagi.sonra}
            </p>
          )}
        </section>
      ))}

      <section className={styles.section}>
        <h2 className={styles.heading}>{t.iletisim.baslik}</h2>
        <p className={styles.body}>
          {t.iletisim.epostaliOnce}
          <a href={`mailto:${adres}`} className={styles.link}>
            {adres}
          </a>
          {t.iletisim.epostaliSonra}
        </p>
      </section>
    </main>
  )
}
