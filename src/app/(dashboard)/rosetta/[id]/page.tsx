import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth/index'
import { canUseRosetta } from '@/lib/rosetta/access'
import {
  getExternalSuggestions,
  getPendingSync,
  getPlaylistHeader,
  getPlaylistOffenders,
  getPlaylistTracks,
  runSuggest,
} from '@/lib/rosetta/queries'
import { PlaylistWorkbench } from '@/components/rosetta/playlist-workbench'
import styles from '@/components/rosetta/rosetta.module.css'

export const metadata: Metadata = {
  title: 'Playlist tezgâhı — Rosetta',
}

const tr = (n: number) => n.toLocaleString('tr-TR')

/**
 * /rosetta/[id] — tek playlist'in tezgâhı.
 *
 * Efendim'in tarifi (2026-08-04): "playlistim görüntülenecek, öneri ve kaldırma
 * panelleri olacak … senkronize et dediğimde Spotify'da istediğim ekleme
 * çıkarmalar yapılacak."
 *
 * ⚠ Öneri kaynağı şu an `rosetta_suggest` (0197/0198) — kullanıcının KENDİ
 * kütüphanesinden, bekçiden geçenler. Efendim "öneri algoritmasını şimdi
 * kurma" dedi; gerçek algoritma (haftalık Discover karışımı dahil) ayrı bir
 * işte gelecek. Şema hazır (0205 `bucket`).
 */
export default async function RosettaPlaylistPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const user = await requireAuth(`/rosetta/${id}`)
  if (!canUseRosetta(user.email)) notFound()

  const header = await getPlaylistHeader(user.id, id)
  // ⚠ Başka kullanıcının listesi de buraya düşer (sorgu `user_id` filtreli).
  // 404 doğru cevap: varlığını sızdırma.
  if (!header) notFound()

  const [tracks, offenders, suggestions, external, pending] = await Promise.all([
    getPlaylistTracks(user.id, id),
    getPlaylistOffenders(user.id, id, 25),
    runSuggest(user.id, id, 25),
    // ⚠ Sayfa açılışında dış API'ye DOKUNULMAZ — yalnız DB'deki mevcut
    // öneriler okunur. Yeni çekim kullanıcının "yenile" tıklamasıyla olur.
    getExternalSuggestions(user.id, id, 20),
    getPendingSync(user.id, id),
  ])

  return (
    <div className={styles.page}>
      <header>
        <Link href="/rosetta" className={styles.backLink}>
          ← Tüm listeler
        </Link>
        <h1 className={styles.title}>{header.name}</h1>
        <p className={styles.subtitle}>
          {tr(tracks.length)} şarkı
          {offenders.length > 0 && ` · ${tr(offenders.length)} tanesi havayı bozuyor olabilir`}
        </p>
      </header>

      <PlaylistWorkbench
        playlistId={id}
        playlistName={header.name}
        spotifyId={header.spotify_id}
        tracks={tracks}
        offenders={offenders}
        suggestions={suggestions}
        external={external}
        pending={pending}
        // Ad önerisi ikincil özellik (Efendim: "güzel ama ikincil"). Gerçek
        // üretim öneri algoritmasıyla birlikte gelecek; şimdilik boş —
        // uydurma ad göstermek, hiç göstermemekten kötü.
        nameIdeas={[]}
      />
    </div>
  )
}
