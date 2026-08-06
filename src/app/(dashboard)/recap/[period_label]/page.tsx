import Link from 'next/link'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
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
/** 'YYYY-MM-DD' → '15 MART' (UTC — yerel saat kaymasın). Kart 9 zirve gün etiketi. */
function formatBigDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return ''
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)))
    .toLocaleUpperCase('tr-TR')
}

export default async function RecapDetailPage({
  params,
}: {
  params: Promise<{ period_label: string }>
}) {
  const user = await requireAuth('/recap')
  const { period_label } = await params

  const recap = await getRecapDetail(user.id, decodeURIComponent(period_label))
  if (recap?.cover) {
    const coverArtId = pickRecapCoverArt(`${user.id}:${recap.periodLabel}`)

    // Kart 9 (yıl özeti poster) yalnız YILLIK recap'te — mevcut alanları tek
    // postere toplar, yeni payload alanı gerektirmez (§1.5). Aylıkta null.
    const yearMatrix: import('@/components/recap/recap-deck').RecapDeckData['yearMatrix'] =
      recap.year !== null
        ? {
            minutes: recap.manifesto?.minutes ?? null,
            // En çok keşif yapılan aydaki YENİ sanatçı sayısı (ham) — discovery
            // payload'ından doğrudan. ⚠ Önce burada yanlış bir "oran" vardı
            // (ayın new_artists'ini yıllık toplam artists'e bölmek); düzeltildi.
            newArtists: recap.discovery?.new_artists ?? null,
            streakDays: recap.streak?.days ?? null,
            peakDayLabel: recap.peakDay ? formatBigDate(recap.peakDay.day) : null,
          }
        : null

    // Kart 10 (plaket) yalnız toplam dakika hazırsa basılır — kullanıcı adı
    // social_profiles'tan; yoksa nötr ada düşülür (uydurma isim üretilmez).
    let placard: import('@/components/recap/recap-deck').RecapDeckData['placard'] = null
    if (recap.manifesto && recap.manifesto.minutes > 0) {
      const supabase = await createClient()
      const { data: profile } = await supabase
        .from('social_profiles')
        .select('display_name')
        .eq('user_id', user.id)
        .maybeSingle()
      placard = {
        displayName: profile?.display_name?.trim() || 'Rosso Dinleyicisi',
        volumeLabel:
          recap.year !== null ? `VOL. ${recap.year}` : recap.periodLabel.toLocaleUpperCase('tr-TR'),
        minutes: recap.manifesto.minutes,
        coverArtId,
      }
    }

    return (
      <RecapDeck
        data={{
          title: recap.year !== null ? String(recap.year) : recap.periodLabel,
          coverArtId,
          issueLabel: recap.cover.issue_label,
          // A13.7 + A13.2 + A13.8 — manifesto DİPNOTU (ayrı kart değil, plan gereği).
          // Mevcut manifesto payload'ına eklenir; yoksa alan gelmez, satır basılmaz.
          manifesto: recap.manifesto
            ? {
                ...recap.manifesto,
                genre_count: recap.extras?.genre_variety?.genre_count,
                new_artists: recap.extras?.discovery_total?.new_artists,
                listening_age: recap.extras?.listening_age?.age,
              }
            : null,
          // A13.3 — #1 sanatçıya gerçek dinleme SAATİ eklenir (yalnız ilk sıra).
          // Ad eşleşmezse saat basılmaz: yanlış sanatçıya saat yazmaktansa hiç
          // yazmamak doğru.
          topArtists: recap.topArtists.map((a, i) =>
            i === 0 && recap.extras?.number_one?.artist_name === a.name
              ? { ...a, hours: recap.extras.number_one.artist_hours }
              : a,
          ),
          topTracks: recap.topTracks,
          discovery: recap.discovery,
          streak: recap.streak,
          peakDay: recap.peakDay,
          soundscape: recap.soundscape
            ? { hourly: recap.soundscape.hourly, peakHour: recap.soundscape.peak_hour }
            : null,
          // A13.1 — payload'dan geldiği gibi; cron örneklem yetersizse hiç yazmaz.
          mood: recap.mood,
          // A13.5 — snake_case payload → camelCase prop.
          obsession: recap.obsession
            ? {
                title: recap.obsession.title,
                artist: recap.obsession.artist,
                plays: recap.obsession.plays,
                hours: recap.obsession.hours,
                sharePct: recap.obsession.share_pct,
                spanDays: recap.obsession.span_days,
                peakWindowPlays: recap.obsession.peak_window_plays,
                peakWindowStart: recap.obsession.peak_window_start,
              }
            : null,
          // A13.6 — yalnız yıllıkta göster: bir ayda "baştan sona albüm"
          // iddiası zayıf kalır (3 farklı şarkı bir ayda kolayca birikir).
          topAlbums:
            recap.year !== null
              ? recap.topAlbums.map((a) => ({
                  album: a.album,
                  artist: a.artist,
                  distinctTracks: a.distinct_tracks,
                  plays: a.plays,
                  hours: a.hours,
                }))
              : [],
          yearMatrix,
          placard,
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
