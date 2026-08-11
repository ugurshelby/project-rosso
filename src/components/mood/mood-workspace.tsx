'use client'

import { useState, useTransition } from 'react'
import { X, RotateCcw } from 'lucide-react'
import { TrackTable } from '@/components/playlists/track-table'
import { moodGizlenenleriKaydet } from '@/app/(dashboard)/playlists/mood/[key]/actions'
import styles from './mood.module.css'

/** `TrackTable`'ın beklediği satır şekli — mood tarafında üretiliyor. */
type TrackRow = Parameters<typeof TrackTable>[0]['rows'][number]

interface MoodWorkspaceProps {
  moodKey: string
  rows: TrackRow[]
  /** Sunucudan gelen başlangıç değeri (migration 0255). */
  initialHidden: string[]
}

/**
 * Mood çalışma alanı — listeyi Spotify'a göndermeden ÖNCE düzenleme yüzeyi.
 *
 * Efendim'in isteği (2026-08-08):
 *   *"Ruhunu sevdim, içerik pürüzlü → listeye gir, şarkı çıkar, sonra
 *    Spotify'a ekle."*
 *
 * ## Neden "gizlenenler" tutuluyor, "kalanlar" değil
 * Paket cron'la tazelenir ve yeni şarkılar gelir. Kalanları saklasaydık,
 * tazeleme sonrası **yeni şarkılar hiç görünmezdi** (kullanıcı onları
 * seçmemişti). Çıkarılanları saklayınca: yeni şarkılar otomatik akar,
 * kullanıcının reddettikleri gizli kalır. Niyet korunur.
 *
 * ## Neden iyimser güncelleme
 * Şarkı çıkarma **geri alınabilir** bir işlem (aynı turda "Geri al" var).
 * Sunucu yanıtını beklemek listeyi donuk hissettirirdi. Yazma başarısız
 * olursa durum geri alınıyor ve kullanıcıya söyleniyor.
 */
export function MoodWorkspace({ moodKey, rows, initialHidden }: MoodWorkspaceProps) {
  const [hidden, setHidden] = useState<string[]>(initialHidden)
  const [hata, setHata] = useState<string | null>(null)
  const [bekliyor, startTransition] = useTransition()

  const gizliSet = new Set(hidden)
  const gorunenler = rows.filter((r) => !gizliSet.has(r.tracks?.id ?? ''))
  const cikarilanSayisi = rows.length - gorunenler.length

  function kaydet(yeniGizli: string[]) {
    const oncekiler = hidden
    setHidden(yeniGizli) // iyimser
    setHata(null)
    startTransition(async () => {
      const sonuc = await moodGizlenenleriKaydet(moodKey, yeniGizli)
      if (!sonuc.ok) {
        setHidden(oncekiler) // geri al — yalan söyleme
        setHata(sonuc.hata)
      }
    })
  }

  /**
   * Rosso'dan çıkarma DB yazımıyla birlikte Spotify'a da yayılır
   * (Efendim, 2026-08-11: "rossodan çıkardığımda spotifydan da çıkmalı").
   * Fire-and-forget: Rosso tarafı zaten `kaydet` ile garanti; Spotify
   * çağrısı başarısız olsa da kullanıcının gördüğü liste doğru kalır
   * (`/api/mood/remove-track` kendi içinde bunu warning olarak işler).
   */
  const cikar = (trackId: string, spotifyTrackId: string | null | undefined) => {
    kaydet([...hidden, trackId])
    if (spotifyTrackId) {
      fetch('/api/mood/remove-track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moodKey, spotifyTrackId }),
      }).catch((err) => {
        console.warn('[mood] Spotify senkron çağrısı başarısız:', err)
      })
    }
  }
  const hepsiniGeriAl = () => kaydet([])

  return (
    <>
      <div className={styles.workspaceBar}>
        <p className={styles.workspaceCount} role="status">
          {gorunenler.length} şarkı
          {cikarilanSayisi > 0 && (
            <span className={styles.workspaceRemoved}> · {cikarilanSayisi} çıkarıldı</span>
          )}
        </p>

        {cikarilanSayisi > 0 && (
          <button
            type="button"
            className={styles.workspaceUndo}
            onClick={hepsiniGeriAl}
            disabled={bekliyor}
          >
            <RotateCcw size={14} aria-hidden />
            Hepsini geri al
          </button>
        )}
      </div>

      {hata && (
        <p className={styles.workspaceError} role="alert">
          {hata}
        </p>
      )}

      {gorunenler.length === 0 ? (
        <p className={styles.preparing} role="status">
          Bu andaki tüm şarkıları çıkardın. Geri almak için yukarıdaki düğmeyi kullan.
        </p>
      ) : (
        <div className={styles.workspaceList}>
          <TrackTable rows={gorunenler} />

          {/* Çıkarma düğmeleri ayrı katmanda: `TrackTable` paylaşılan bir
              bileşen (playlist detay da kullanıyor) — ona mood'a özel bir
              prop eklemek onu kirletirdi. Satır hizası CSS ile kuruluyor. */}
          <ul className={styles.workspaceActions} aria-label="Şarkı çıkarma">
            {gorunenler.map((r) => (
              <li key={r.tracks?.id ?? r.position}>
                <button
                  type="button"
                  className={styles.removeBtn}
                  onClick={() => cikar(r.tracks?.id ?? '', r.tracks?.spotify_id)}
                  disabled={bekliyor || !r.tracks?.id}
                  aria-label={`${r.tracks?.title ?? 'Şarkı'} — listeden çıkar`}
                  title="Listeden çıkar"
                >
                  <X size={15} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  )
}
