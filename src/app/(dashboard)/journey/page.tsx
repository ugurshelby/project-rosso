import Link from 'next/link'
import dynamic from 'next/dynamic'
import { requireAuth } from '@/lib/auth'
import { phaseGuard } from '@/lib/phase/guard'
import { getJourneyArc, getJourneyYearsPackage } from '@/lib/journey/read'
import { getTasteProfile } from '@/lib/analytics/taste-profile'
import { matchVibeCard } from '@/lib/vibe-cards/match'
import styles from './journey.module.css'

// B2.5 (2026-07-19, gece oturumu performans turu): ağır motion/react
// bileşenleri kendi chunk'larına ayrıldı (dashboard.tsx'teki chart
// deseniyle aynı) — diğer rotaların paylaşımlı bundle'ı şişmiyor.
const JourneyView = dynamic(() => import('@/components/journey/journey-view').then(m => ({ default: m.JourneyView })))

/** Bento mozaiğinde bir yıl için kaç kapak gösterilir. */
const COVERS_PER_YEAR = 12

// FAZ D (2026-07-19, big-changes.md): kilit sistemi, anket (ritüel) ve
// algoritmik anlatı motoru kaldırıldı. Journey artık recap verisi hazır
// olduğu anda doğrudan açılır — kilit, anket ve şablon-cümle üretimi yok.
// Kural: veriyi doğrudan gösteren her şey kalır, kural-tabanlı yorum gider.
export default async function JourneyPage() {
  const user = await requireAuth('/journey')

  // P0.3 faz kilidi: veri yoksa boş ekran değil, açıklayıcı durum.
  const locked = await phaseGuard(user.id, 'canSeeJourney', 'Musical Journey', 3)
  if (locked) return locked

  // 2026-07-31 (Aşama 3, paket #1): Yıl kartları + kapak mozaiği artık TEK
  // sorguda `journey_year_pkg`'den geliyor.
  //
  // ÖNCESİ: `get_journey_years` (3303 ms ort.) + yıl başına AYRI kapak sorgusu
  // (N+1, Bulgu 4.4-A) — üstelik kapaklar yıllar gelene kadar BAŞLAYAMIYORDU.
  // SONRASI: tek `select` → 0,13 ms (ölçüldü).
  //
  // Paket cron'la üretilir: açık yıl AYLIK, kapanmış yıl bir kez ve DONAR
  // (Efendim kararı 2026-07-31; ölçüm: kapalı yılların son kaydı hep 31 Aralık).
  const [arc, pkg, tasteProfile] = await Promise.all([
    getJourneyArc(user.id),
    getJourneyYearsPackage(user.id, COVERS_PER_YEAR),
    getTasteProfile(user.id),
  ])

  // ⚠ PAKET YOKSA CANLI HESAP YAPILMAZ (§12.4-A bağlayıcı kuralı).
  // Kullanıcı Faz 3'e yeni geçtiyse ya da ZIP yeni işlendiyse paket henüz
  // üretilmemiş olabilir. Eski yola düşmek 3303 ms + N sorguyu EN KÖTÜ ANDA
  // (ilk ziyaret) geri getirirdi — Bulgu 4.5-A'nın hikâyesi.
  if (!pkg) {
    return (
      <div className={styles.emptyPage}>
        <h1 className={styles.emptyTitle}>Yolculuğun hazırlanıyor</h1>
        <p className={styles.emptyBody}>
          Müzik geçmişin analiz ediliyor. Birkaç dakika içinde burada olacak.
        </p>
        <Link href="/recap" className={styles.backLink}>← Recap&apos;lere dön</Link>
      </div>
    )
  }

  const { years, covers } = pkg

  // Yıl verisi yoksa yolculuk anlatılamaz — uydurma ekran göstermeyiz.
  if (!arc || years.length === 0) {
    return (
      <div className={styles.emptyPage}>
        <h1 className={styles.emptyTitle}>Henüz yeterli dinleme yok</h1>
        <p className={styles.emptyBody}>
          Yolculuğun için biraz daha müzik birikmesi gerekiyor.
        </p>
        <Link href="/recap" className={styles.backLink}>← Recap&apos;lere dön</Link>
      </div>
    )
  }

  return (
    <JourneyView
      arc={arc}
      years={years}
      covers={covers}
      vibeCardId={matchVibeCard(tasteProfile, user.id)}
      userId={user.id}
    />
  )
}
