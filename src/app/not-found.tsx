import Link from 'next/link'
import styles from './status-page.module.css'

/*
  Not: design-components/404-screen.css (retro TV illüstrasyonu) KULLANILMADI —
  sonsuz CRT statik animasyonu (animation: b infinite) design.md §7
  "sürekli pulse/dönen element yasak" + "dekoratif animasyon yasağı" ile çelişiyor.
  Bunun yerine design.md ile uyumlu sade durum sayfası (empty-state estetiği).
*/
export default function NotFound() {
  return (
    <div className={styles.wrapper}>
      <span className={styles.code}>404</span>
      <h1 className={styles.title}>Bu sayfa yok</h1>
      <p className={styles.description}>
        Aradığın bağlantı taşınmış ya da hiç var olmamış olabilir.
      </p>
      <Link href="/dashboard" className={styles.cta}>
        Ana sayfaya dön
      </Link>
    </div>
  )
}
