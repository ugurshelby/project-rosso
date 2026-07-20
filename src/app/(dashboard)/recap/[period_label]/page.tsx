import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { getRecapCoverStats } from '@/lib/recap/read'
import { pickRecapCoverArt } from '@/lib/recap/cover-art'
import { RecapStage } from '@/components/recap/recap-stage'
import { CoverCard } from '@/components/recap/cards/cover-card'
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
 * ⚠ Bu hâlâ FAZ R0 — yalnız YILLIK ("2025" gibi 4 haneli period_label) ve
 * yalnız Kart 1 canlı. Aylık + kalan yıllık kartlar FAZ R1/R2'de eklenecek;
 * Efendim ekran görüntüsüyle onaylamadan bir sonraki karta geçilmez (plan §5).
 * Diğer tüm durumlarda eski boş plaket korunur — bağlantılar kırık görünmez.
 */
export default async function RecapDetailPage({
  params,
}: {
  params: Promise<{ period_label: string }>
}) {
  const user = await requireAuth('/recap')
  const { period_label } = await params

  const yearMatch = /^\d{4}$/.exec(period_label)
  if (yearMatch) {
    const year = Number(period_label)
    const stats = await getRecapCoverStats(user.id, year)
    if (stats) {
      const coverArtId = pickRecapCoverArt(`${user.id}:${period_label}`)
      return (
        <RecapStage cardKey="cover">
          <CoverCard year={stats.year} coverArtId={coverArtId} issueLabel="ANNUAL ARCHIVE" />
        </RecapStage>
      )
    }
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
