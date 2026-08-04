import Link from 'next/link'
import type { WorkshopPlaylist } from '@/lib/rosetta/types'
import { CLASS_LABELS } from '@/lib/rosetta/types'
import styles from './rosetta.module.css'

/**
 * Atölye ızgarası — el yapımı playlist'ler.
 *
 * ⚠ Dönemsel Rosso arşivi burada YOK (0205 `rosetta_workshop_playlists` DB
 * tarafında eler). Efendim: "top dönemseller hariç". Ölçüldü: 112 playlist'in
 * 73'ü arşiv, 39'u el yapımı.
 *
 * Server Component: tıklanabilir kartlar, istemci durumu yok.
 */

const tr = (n: number) => n.toLocaleString('tr-TR')

export function WorkshopGrid({ playlists }: { playlists: WorkshopPlaylist[] }) {
  if (playlists.length === 0) {
    return (
      <div className={styles.empty}>
        Henüz el yapımı playlist&apos;in yok. Spotify&apos;da bir liste oluşturup senkronladığında
        burada görünür.
      </div>
    )
  }

  return (
    <div className={styles.workshopGrid}>
      {playlists.map((p) => {
        // Canlı eşiği 50: son 90 günde bu kadar dinlenme "bu liste yaşıyor"
        // demek (ölçüldü 2026-08-04: 39 listenin 14'ü bu eşiğin üstünde).
        const canli = p.recent_plays >= 50
        return (
          <Link key={p.playlist_id} href={`/rosetta/${p.playlist_id}`} className={styles.workshopCard}>
            <div className={styles.workshopCover}>
              {p.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.image_url} alt="" className={styles.workshopImg} loading="lazy" />
              ) : (
                <span className={styles.workshopInitial} aria-hidden="true">
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              {p.pending_sync > 0 && (
                <span className={styles.pendingBadge}>{tr(p.pending_sync)} bekliyor</span>
              )}
            </div>

            <div className={styles.workshopBody}>
              <span className={styles.workshopName}>{p.name}</span>
              <span className={styles.workshopMeta}>
                {p.track_count != null ? `${tr(p.track_count)} şarkı` : '—'}
                {p.class && ` · ${CLASS_LABELS[p.class]?.label ?? p.class}`}
              </span>
              {/* Canlı/arşiv ayrımı: kullanıcı hangi listeye emek vereceğini
                  bilsin. 25 liste arşiv — onlarla uğraşmak boşuna. */}
              <span className={canli ? styles.liveTag : styles.archiveTag}>
                {canli ? `${tr(p.recent_plays)} dinleme · 90 gün` : 'son 90 günde sessiz'}
              </span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
