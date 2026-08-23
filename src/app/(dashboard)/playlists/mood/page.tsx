import type { Metadata } from 'next'
import { requireAuth } from '@/lib/auth'
import { phaseGuard } from '@/lib/phase/guard'
import { MOODS } from '@/lib/analytics/mood'
import { PlaylistCard, type PlaylistCardData } from '@/components/playlists/playlist-card'
import { MoodCover } from '@/components/mood/mood-cover'
import playlistStyles from '@/components/playlists/playlists.module.css'
import styles from '@/components/mood/mood.module.css'

export const metadata: Metadata = {
  title: 'Anlar',
}

/**
 * Mood/an playlist'leri (FAZ MOOD). Playlist sayfasıyla BİREBİR aynı görsel dil:
 * aynı PlaylistCard ızgarası. Her mood bir "playlist kartı" gibi görünür.
 */
export default async function MoodPage() {
  const user = await requireAuth()

  // P0.3 faz kilidi: veri yoksa boş ekran değil, açıklayıcı durum.
  const locked = await phaseGuard(user.id, 'canSeeMood', 'Anlar', 3)
  if (locked) return locked

  // 2026-07-30 (Aşama 0, Bulgu 5.1-A): Bu sayfa eskiden 5 mood'un TAMAMINI
  // çekiyordu (5 × `mood_playlist`, her biri ~1533 ms ≈ 7,6 sn) — ama şarkıların
  // kendisini KULLANMIYORDU, yalnız `tracks.length` sayısını gösteriyordu.
  // Beş kez matbaayı çalıştırıp yalnız sayfa sayısını okumak gibiydi.
  //
  // Efendim'in ürün kararı (2026-07-30): mood playlist'leri **sabit 50 şarkı**.
  // Sayı sabitlenince kartta göstermenin bilgi değeri kalmıyor — beş kart da
  // aynı sayıyı yazardı. Kart artık mood'un KİMLİĞİNİ gösteriyor (tagline).
  //
  // ⚠ ÖLÇÜLDÜ, "50" YAZILMADI: RPC her zaman 50 döndürmüyor. Gerçek
  // kullanıcılarda ölçüm 50/50/50/50/50 · 50/50/**32**/50/**47** · 50/50/50/50/50;
  // az dinlemesi olanlarda **0–1**. Karta sabit "50 şarkı" basmak, verisi az
  // kullanıcıya yalan söylemek olurdu. Gerçek sayı detay sayfasında zaten
  // doğru geliyor (orada playlist gerçekten çekiliyor).
  //
  // Kazanç: bu sayfa artık DB'ye HİÇ sorgu atmıyor (~7,6 sn → ~0 ms).
  const cards = MOODS.map((m) => {
    const data: PlaylistCardData = {
      id: m.key,
      name: m.title,
      platform: 'spotify',
      // null → sayı satırı basılmaz; yerine mood'un kimliği (tagline) gelir.
      track_count: null,
      subtitle: m.tagline,
      cover_url: null,
      synced_at: null,
      coverNode: <MoodCover moodKey={m.key} className={playlistStyles.coverImg} />,
    }
    return { def: m, data }
  })

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>ANLAR</p>
        <h1 className={styles.title}>Gününün Farklı Sen&apos;leri</h1>
        <p className={styles.subtitle}>
          Rosso, dinleme örüntünden gününün anlarını çıkardı. Her biri senin
          verinden — kimsenin değil.
        </p>
      </header>

      <div className={`${playlistStyles.grid} ${styles.anlarIzgarasi}`} aria-label="Anlar ızgarası">
        {cards.map(({ def, data }) => (
          <PlaylistCard key={def.key} playlist={data} href={`/playlists/mood/${def.key}`} compact />
        ))}
      </div>
    </div>
  )
}
