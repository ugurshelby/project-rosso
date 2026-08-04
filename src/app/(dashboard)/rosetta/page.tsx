import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth/index'
import { canUseRosetta } from '@/lib/rosetta/access'
import { getWorkshopPlaylists } from '@/lib/rosetta/queries'
import { WorkshopGrid } from '@/components/rosetta/workshop-grid'
import styles from '@/components/rosetta/rosetta.module.css'

export const metadata: Metadata = {
  title: 'Rosetta — Rosso',
}

/** Sayıyı Türkçe binlik ayraçla yazar — dashboard-design §3.5. */
const tr = (n: number) => n.toLocaleString('tr-TR')

/**
 * /rosetta — Playlist atölyesi (Beta).
 *
 * ⚠ Beta kilidi `canUseRosetta`; API rotaları AYNI fonksiyonu çağırır. Kilit
 * "hangi sayfadayım"a değil "kimin verisi"ne bakar. Erişim yoksa 404 — beta
 * özelliğin varlığı sızdırılmaz.
 *
 * ⚠ YÖN DEĞİŞİKLİĞİ (2026-08-04): eski etiketleme akışı ("130 kart, 33 çip")
 * buradan kaldırıldı — Efendim "çok uzun mesai" dedi. Etiketleme/anayasa/
 * manifesto ekranları `/rosetta/gelismis` altına taşındı; motoru besledikleri
 * için silinmediler, ama artık ana yol DEĞİLLER.
 */
export default async function RosettaPage() {
  const user = await requireAuth('/rosetta')
  if (!canUseRosetta(user.email)) notFound()

  const playlists = await getWorkshopPlaylists(user.id)
  const canli = playlists.filter((p) => p.recent_plays >= 50).length
  const bekleyen = playlists.reduce((t, p) => t + p.pending_sync, 0)

  return (
    <div className={styles.page}>
      <header>
        <p className={styles.eyebrow}>MÜZİK İŞLETİM SİSTEMİ</p>
        <h1 className={styles.title}>
          Rosetta
          <span className={styles.betaPill}>BETA</span>
        </h1>
        <p className={styles.subtitle}>
          Bir listeye gir; ona yakışacak şarkıları gör, havasını bozanları çıkar, sonra
          Spotify&apos;a senkronla.
        </p>
      </header>

      <div className={styles.topRow}>
        <span className={styles.cardMeta}>
          {/* Sayılar Türkçe binlik ayraçla — dashboard-design §3.5 */}
          {tr(playlists.length)} liste · {tr(canli)} tanesi son 90 günde canlı
          {bekleyen > 0 && ` · ${tr(bekleyen)} değişiklik senkron bekliyor`}
        </span>
        <Link href="/rosetta/gelismis" className={styles.ghostLink}>
          Gelişmiş: etiketler, anayasalar, manifesto
        </Link>
      </div>

      <WorkshopGrid playlists={playlists} />
    </div>
  )
}
