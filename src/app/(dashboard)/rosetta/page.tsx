import type { Metadata } from 'next'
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
  title: 'Rosetta — Rosso',
}

/** Sayıyı Türkçe binlik ayraçla yazar — dashboard-design §3.5 (`3.456`). */
const tr = (n: number) => n.toLocaleString('tr-TR')

/** Anotasyon dizisini `target_id → kayıt` haritasına çevirir. */
function byTarget(list: RosettaAnnotation[]): Record<string, RosettaAnnotation> {
  const map: Record<string, RosettaAnnotation> = {}
  for (const a of list) map[a.target_id] = a
  return map
}

/**
 * /rosetta — Müzik İşletim Sistemi paneli (Beta).
 *
 * ⚠ Beta kilidi `canUseRosetta`; API rotaları AYNI fonksiyonu çağırır. Kilit
 * "hangi sayfadayım"a değil "kimin verisi"ne bakar. Erişim yoksa 404 — beta
 * özelliğin varlığı sızdırılmaz.
 *
 * Veriyi server'da toplayıp client kabuğuna veriyoruz: etiketleme ve anayasa
 * düzenleme etkileşimli, ama ilk yükte tek tur sorgu yapılıyor.
 */
export default async function RosettaPage() {
  const user = await requireAuth('/rosetta')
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

  // Zaten etiketlenmiş hedefler de akışta görünmeli — kullanıcı geri dönüp
  // düzenleyebilsin. Aday sorguları etiketlenmişleri elediği için burada
  // birleştiriyoruz.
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
        <p className={styles.eyebrow}>MÜZİK İŞLETİM SİSTEMİ</p>
        <h1 className={styles.title}>
          Rosetta
          <span className={styles.betaPill}>BETA</span>
        </h1>
        <p className={styles.subtitle}>
          Playlist&apos;lerine anlam, sınır ve amaç yükle. Sistem bunları çalıştırılabilir kurala
          çevirir: yeni bir şarkı bu listeye girer mi, girmez mi.
        </p>
      </header>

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
