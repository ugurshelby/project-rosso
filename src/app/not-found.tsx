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

      {/*
        ⚠ Birincil hedef `/` — `/dashboard` DEĞİL (düzeltildi 2026-08-21).
        Buton "Ana sayfaya dön" diyordu ama dashboard'a gidiyordu: giriş
        yapmamış biri (örn. aramadan gelen ziyaretçi) oradan `/login`'e
        düşüyordu. Etiketle hedef arasındaki bu uyuşmazlık, 404'ü ikinci
        bir çıkmaz sokak yapıyordu.
      */}
      <Link href="/" className={styles.cta}>
        Ana sayfaya dön
      </Link>

      {/*
        İkincil yollar: tek çıkış sunan bir 404 ölü sondur. Arama motorundan
        gelen ziyaretçiye içeriğe giden başka kapılar da açılıyor — hem
        kullanıcı için hem iç linkleme için.
      */}
      <nav className={styles.altLinks} aria-label="Diğer sayfalar">
        <Link href="/blog">Blog</Link>
        <Link href="/help">Yardım</Link>
        <Link href="/pricing">Planlar</Link>
      </nav>
    </div>
  )
}
