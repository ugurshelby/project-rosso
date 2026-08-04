import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireAuth } from '@/lib/auth/index'
import { canUseRosetta } from '@/lib/rosetta/access'
import {
  getAnnotationCandidates,
  getAnnotations,
  getArtistCandidates,
  getConstitutions,
  getManifesto,
  getPlaylistCandidates,
  getTags,
} from '@/lib/rosetta/queries'
import type { RosettaAnnotation } from '@/lib/rosetta/types'
import { RosettaShell } from '@/components/rosetta/rosetta-shell'
import type { AnnotateTarget } from '@/components/rosetta/annotate-panel'
import styles from '@/components/rosetta/rosetta.module.css'

export const metadata: Metadata = {
  title: 'Rosetta — Gelişmiş',
}

const tr = (n: number) => n.toLocaleString('tr-TR')

/** Anotasyon dizisini `target_id → kayıt` haritasına çevirir. */
function byTarget(list: RosettaAnnotation[]): Record<string, RosettaAnnotation> {
  const map: Record<string, RosettaAnnotation> = {}
  for (const a of list) map[a.target_id] = a
  return map
}

/**
 * /rosetta/gelismis — motorun ayar odası.
 *
 * ⚠ Bu ekranlar 2026-08-04'te ANA YOLDAN ÇEKİLDİ. Efendim: "hâlâ çok uzun
 * mesai." Ölçülmüştü: 130 kart × 33 çip ≈ 65 dakika, üstelik aday şarkıların
 * 10'u hiçbir listede yoktu (etiketlemek hiçbir anayasayı beslemiyordu).
 *
 * SİLİNMEDİLER çünkü motoru besleyen tek şey bunlar: mihenk taşı olmadan
 * `rosetta_gate` "bozan şarkı" diyemez, öneri üretemez. Ana yol artık
 * `/rosetta` playlist atölyesi; burası isteyenin girdiği ayar odası.
 */
export default async function RosettaAdvancedPage() {
  const user = await requireAuth('/rosetta/gelismis')
  if (!canUseRosetta(user.email)) notFound()

  const [
    constitutions,
    tags,
    trackCands,
    artistCands,
    playlistCands,
    trackAnns,
    artistAnns,
    playlistAnns,
    manifesto,
  ] = await Promise.all([
    getConstitutions(user.id),
    getTags(user.id),
    getAnnotationCandidates(user.id, 40),
    getArtistCandidates(user.id, 30),
    getPlaylistCandidates(user.id, 60),
    getAnnotations(user.id, 'track'),
    getAnnotations(user.id, 'artist'),
    getAnnotations(user.id, 'playlist'),
    getManifesto(user.id),
  ])

  const trackTargets: AnnotateTarget[] = trackCands.map((t) => ({
    id: t.track_id,
    title: t.title,
    subtitle: t.artist_name,
    imageUrl: t.image_url,
    meta: `${tr(t.play_count)} dinleme`,
  }))

  const artistTargets: AnnotateTarget[] = artistCands.map((a) => ({
    id: a.artist_id,
    title: a.artist_name,
    subtitle: `${tr(a.track_count)} şarkı`,
    imageUrl: a.image_url,
    meta: `${tr(a.play_count)} dinleme`,
  }))

  const playlistTargets: AnnotateTarget[] = playlistCands.map((p) => ({
    id: p.playlist_id,
    title: p.name,
    subtitle: p.has_annotation ? 'etiketli' : null,
    imageUrl: p.image_url,
    meta: p.track_count != null ? `${tr(p.track_count)} şarkı` : null,
  }))

  return (
    <div className={styles.page}>
      <header>
        <Link href="/rosetta" className={styles.backLink}>
          ← Playlist atölyesi
        </Link>
        <h1 className={styles.title}>Gelişmiş</h1>
        <p className={styles.subtitle}>
          Motorun ayar odası. Bekçinin ne bildiği buradan belirlenir: mihenk taşı şarkılar,
          playlist anayasaları ve global sınırlar.
        </p>
      </header>

      <div className={styles.note}>
        Burayı doldurmak <strong>zorunlu değil</strong> — ama bekçi ancak buradaki örneklerden
        öğrenir. Bir listenin önerileri zayıfsa, o listenin anayasasında &quot;aranan his&quot;
        seçili mi diye bak.
      </div>

      <RosettaShell
        tagsByFacet={tags}
        trackTargets={trackTargets}
        artistTargets={artistTargets}
        playlistTargets={playlistTargets}
        trackAnnotations={byTarget(trackAnns)}
        artistAnnotations={byTarget(artistAnns)}
        playlistAnnotations={byTarget(playlistAnns)}
        constitutions={constitutions}
        manifesto={manifesto}
      />
    </div>
  )
}
