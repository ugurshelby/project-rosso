import Link from 'next/link'
import { cn } from '@/lib/cn'
import styles from '@/app/(marketing)/marketing.module.css'

export function MarketingNav() {
  return (
    <nav className={styles.nav} aria-label="Site menüsü">
      <Link href="/" className={styles.brand}>
        <span className={styles.brandMark} aria-hidden>
          <span className={styles.brandDot} />
        </span>
        ROSSO
      </Link>
      <div className={styles.navLinks}>
        <Link href="/pricing" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Fiyatlandırma
        </Link>
        <Link href="/blog" className={cn(styles.navLink, styles.navLinkHideMobile)}>
          Blog
        </Link>
        {/*
          ⚠ `prefetch={false}` — kimlik sayfaları PAHALI (2026-08-25 ölçümü).

          Landing'in kritik yolu yalnız **3 script / 59 KB**; sayfa bununla
          boyanıyor. Ama ilk boyamadan sonra 18 script daha iniyor ve toplam
          **1117 KB**'a çıkıyor. En büyük parça `/login` + `/register`in
          getirdiği **239 KB Supabase istemcisi** (GoTrue auth + Realtime).

          Landing bir pazarlama sayfası: ziyaretçilerin çoğu okuyup ayrılır.
          Onlara giriş sayfasının kimlik altyapısını indirtmek, mobil veride
          karşılıksız bir maliyet.

          ⚠ Bedeli ÖLÇÜLDÜ, varsayılmadı. Önce *"Next `false` değerinde
          hover'da prefetch eder"* diye yazmıştım; sınadım ve **yanlıştı** —
          hover sonrası inen: **0 KB**. Ama asıl soru gecikme miydi:

              tıklama → /login gezinmesi: **196 ms**

          Prefetch'siz de anında açılıyor. Yani 566 KB'lık indirme, 196 ms'lik
          bir gezinmeyi kurtarmak için herkesten peşin alınıyordu.

          ÖLÇÜM (landing, ilk ziyaret):
            önce : 21 script · 1117 KB
            sonra: 15 script ·  551 KB   → **%51 azalma**
        */}
        <Link href="/login" prefetch={false} className={styles.navLink}>
          Giriş yap
        </Link>
        <Link href="/register" prefetch={false} className={styles.navCta}>
          Kayıt ol
        </Link>
      </div>
    </nav>
  )
}
