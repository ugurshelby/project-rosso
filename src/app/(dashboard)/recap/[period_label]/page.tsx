import { requireAuth } from '@/lib/auth'
import styles from './empty.module.css'

/**
 * Recap story ekranı — BOŞ PLAKET (2026-07-20, Efendim kararı).
 *
 * Efendim: *"Tüm recap ekranlarını sil, hepsini. Ekranlar boş olsun,
 * baştan kuracağız recap mimarisini tamamen baştan. Recap sayfası birebir
 * aynı kalsa da şimdilik hiçbir recap açılmasın."*
 *
 * NEDEN silindi — üç tur üst üste aynı ihlal:
 *   Katmanın kurucu kuralı (recap-journey-design.md §5): "Tam viewport,
 *   scroll YOK." Üç ayrı turda "düzeltildi" denildi, üçünde de scroll
 *   canlıda kaldı. Kök neden her seferinde başka bir yerdeydi (aspect-ratio
 *   → yükseklik zinciri → html overflow); yani yama üstüne yama birikmişti
 *   ve mimari sözleşmeyi taşıyacak bir yapı yoktu.
 *
 * Silinen: 24 story-deck dosyası (17 kart + 2 orkestratör + CSS + testler),
 * yearly-narratives.ts, RecapSlideWrapper. Veri tarafı ayrı migration'da.
 *
 * KORUNAN (bilinçli): /recap liste sayfası aynen duruyor.
 *
 * Yeni mimari kurulana kadar bu sayfa yalnız bilgi verir — 404 DÖNMEZ,
 * çünkü liste sayfasındaki bağlantılar kırık görünmemeli.
 */
export default async function RecapDetailPage() {
  await requireAuth('/recap')

  return (
    <main className={styles.wrap}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>YENİDEN KURULUYOR</p>
        <h1 className={styles.title}>Recap ekranları yenileniyor</h1>
        <p className={styles.body}>
          Recap deneyimini baştan tasarlıyoruz. Verilerin yerinde duruyor —
          yeni ekranlar hazır olduğunda burada olacaklar.
        </p>
        <a className={styles.back} href="/recap">
          Recap arşivine dön
        </a>
      </div>
    </main>
  )
}
