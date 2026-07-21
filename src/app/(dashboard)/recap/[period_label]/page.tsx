import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { getRecapDetail } from '@/lib/recap/read'
import { pickRecapCoverArt } from '@/lib/recap/cover-art'
import { RecapDeck } from '@/components/recap/recap-deck'
import styles from './empty.module.css'

/**
 * Recap story ekranı — FAZ R0 (2026-07-20, Efendim'in "sahne + 1 kart önce,
 * gözle onayla, sonra çoğalt" kararı, plan §4).
 *
 * Geçmiş: Efendim *"Tüm recap ekranlarını sil, hepsini... baştan kuracağız."*
 * dedi (2026-07-19) — üç ayrı tur "tam viewport, scroll yok" kuralını bozup
 * düzeltemedi (recap-journey-design.md §1 arıza sicili). Bu yüzden önce TEK
 * kart (Yıllık Kapak) yeni RecapStage sahne kontratıyla kuruldu.
 *
 * ⚠ Bu hâlâ FAZ R0/R3 — yalnız **Kart 1 (Kapak)** canlı; kalan kartlar FAZ
 * R1/R2'de aynı sahneye eklenecek. Veri artık DONMUŞ payload'dan okunuyor
 * (migration 0122 + `app.cron.recap_refresh`), sayfa açılışında hesap yok.
 * Payload/kayıt yoksa eski boş plaket korunur — bağlantılar kırık görünmez.
 */
export default async function RecapDetailPage({
  params,
}: {
  params: Promise<{ period_label: string }>
}) {
  const user = await requireAuth('/recap')
  const { period_label } = await params

  const recap = await getRecapDetail(user.id, decodeURIComponent(period_label))
  if (recap?.cover) {
    return (
      <RecapDeck
        data={{
          title: recap.year !== null ? String(recap.year) : recap.periodLabel,
          coverArtId: pickRecapCoverArt(`${user.id}:${recap.periodLabel}`),
          issueLabel: recap.cover.issue_label,
          manifesto: recap.manifesto,
          topArtists: recap.topArtists,
          topTracks: recap.topTracks,
          discovery: recap.discovery,
          streak: recap.streak,
          peakDay: recap.peakDay,
        }}
      />
    )
  }

  return (
    <main className={styles.wrap}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>YENİDEN KURULUYOR</p>
        <h1 className={styles.title}>Recap ekranları yenileniyor</h1>
        <p className={styles.body}>
          Recap deneyimini baştan tasarlıyoruz. Verilerin yerinde duruyor —
          yeni ekranlar hazır olduğunda burada olacaklar.
        </p>
        <Link className={styles.back} href="/recap">
          Recap arşivine dön
        </Link>
      </div>
    </main>
  )
}
