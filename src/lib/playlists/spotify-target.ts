import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { fetchWithRetry } from './fetch-retry'

/**
 * Spotify playlist oluşturma + şarkı ekleme çekirdeği.
 *
 * 2026-07-28 (plan 07): YT Music + Apple Music kaldırıldı → taşıma motoru
 * (eski src/lib/migration/engine.ts) silindi. Ama bu üç fonksiyon Spotify
 * playlist ÜRETİMİ için de gerekliydi (mood playlist, add-track, generate).
 * Buraya YT/Apple mantığı OLMADAN kurtarıldılar — Rosso saf Spotify.
 */

/** Kullanıcının Spotify access token'ı — süresi dolmuşsa yeniler, şifreyi çözer. */
export async function getSpotifyToken(userId: string): Promise<string> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('platform_connections')
    .select('is_active')
    .eq('user_id', userId)
    .eq('platform', 'spotify')
    .single()

  if (!data?.is_active) throw new Error('Spotify not connected')

  // ensureValidToken: süresi dolduysa YENİLER + şifreyi ÇÖZER (düz token döner).
  // (Eski engine.ts'te getUserTokens bu bug'ı 2026-07-11'de kapatmıştı — Spotify'a
  // şifreli token gidip 401 alınıyordu; ensureValidToken ikisini birden yapar.)
  const { ensureValidToken } = await import('@/lib/services/token-refresh')
  const token = await ensureValidToken(userId, 'spotify')
  if (!token) throw new Error('Spotify token alınamadı (yeniden bağlanma gerekebilir)')
  return token
}

/**
 * Spotify'da yeni playlist oluşturur (ve kütüphaneye ekler). Playlist id döner.
 *
 * KRİTİK (2026-07-09): /users/{uuid}/playlists DEĞİL /me/playlists — Supabase
 * UUID'si Spotify user id sanılınca 404 alınıyordu.
 * KRİTİK (2026-07-25): /me/playlists POST playlist'i oluşturur ama KÜTÜPHANEYE
 * otomatik EKLEMEZ — ayrıca "follow" (PUT .../followers) gerekir, yoksa
 * "Kitaplığım"da görünmez. Follow ikincil: başarısız olsa da playlist oluştu.
 */
export async function createSpotifyPlaylist(
  userId: string,
  name: string,
  description?: string,
): Promise<string> {
  const desc = description?.trim().slice(0, 300) || undefined
  const token = await getSpotifyToken(userId)

  const res = await fetchWithRetry(`https://api.spotify.com/v1/me/playlists`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(desc ? { name, description: desc, public: false } : { name, public: false }),
  })
  if (!res.ok) {
    const detail = await res.text().catch(() => '')
    throw new Error(`Spotify create playlist error: ${res.status} ${detail.slice(0, 200)}`)
  }
  const data = (await res.json()) as { id: string }

  try {
    const followRes = await fetchWithRetry(
      `https://api.spotify.com/v1/playlists/${data.id}/followers`,
      {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ public: false }),
      },
    )
    if (!followRes.ok) {
      console.warn(
        `Spotify follow playlist ${data.id} başarısız: ${followRes.status} — ` +
          `playlist oluştu ama kütüphanede görünmeyebilir`,
      )
    }
  } catch (err) {
    console.warn(
      `Spotify follow playlist ${data.id} exception: ${err instanceof Error ? err.message : String(err)}`,
    )
  }

  return data.id
}

export interface AddTracksResult {
  /** Spotify'a GERÇEKTEN eklenen şarkı sayısı — eşleşme sayısı DEĞİL. */
  addedCount: number
  events: unknown[]
}

export interface RemoveTracksResult {
  /** Spotify'dan GERÇEKTEN silinen şarkı sayısı. */
  removedCount: number
  events: unknown[]
}

/**
 * Spotify playlist'inden şarkı siler (Rosetta atölyesi, 2026-08-04).
 *
 * ⚠ **GERİ ALINAMAZ.** Bu yüzden Rosetta'da iki aşamalı: kullanıcı önce
 * Rosso'da işaretler (`decision='remove'`), sonra ayrıca "senkron et" der.
 * Bu fonksiyon yalnız o ikinci adımda çağrılır — asla tek tıkla değil.
 *
 * ⚠ Uç nokta `/items` — `/tracks` DEĞİL. Spotify `POST|GET|PUT|DELETE
 * /playlists/{id}/tracks`'in dördünü de KALDIRDI, yerine `/items` geldi
 * (`documentation_web_api_MERGED.md` "Changes" bölümü). Ekleme fonksiyonu da
 * `/items` kullanıyor; ikisi tutarlı olmalı.
 *
 * ⚠ `snapshot_id` GÖNDERİLMEZ. Spotify'ın DELETE'i isteğe bağlı bir snapshot
 * kabul eder; verilirse playlist o snapshot'tan beri değiştiyse istek reddedilir.
 * Kullanıcı Rosso'da işaretleyip telefonundan playlist'e şarkı eklemiş olabilir —
 * o durumda silme boş yere patlardı. Snapshot'suz çağrı "bu URI'yi bul ve sil"
 * anlamına gelir, aradaki değişiklikten etkilenmez.
 *
 * ⚠ Aynı şarkı playlist'te BİRDEN ÇOK kez varsa Spotify hepsini siler. Bu
 * istenen davranış: kullanıcı "bu şarkı bu listede olmasın" diyor.
 */
export async function removeTracksFromSpotify(
  userId: string,
  targetPlaylistId: string,
  trackIds: string[], // spotify track id'leri
): Promise<RemoveTracksResult> {
  const events: unknown[] = []
  if (trackIds.length === 0) return { removedCount: 0, events }

  const token = await getSpotifyToken(userId)
  if (!token) return { removedCount: 0, events }

  let removedCount = 0
  // Spotify: batch başına max 100 (ekleme ile aynı sınır).
  for (let i = 0; i < trackIds.length; i += 100) {
    const batch = trackIds.slice(i, i + 100)
    const tracks = batch.map((id) => ({ uri: `spotify:track:${id}` }))
    try {
      const res = await fetchWithRetry(
        `https://api.spotify.com/v1/playlists/${targetPlaylistId}/items`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ tracks }),
        },
      )
      if (res.ok) {
        removedCount += batch.length
      } else {
        // ⚠ `break`: kalan batch'leri denemiyoruz. Yetki/playlist hatası
        // kalıcıdır; körlemesine devam etmek Spotify'ı boşuna dürtmek olur.
        const detail = await res.text().catch(() => '')
        events.push({
          step: 'batch_failed',
          status: res.status,
          batchSize: batch.length,
          detail: detail.slice(0, 200),
        })
        break
      }
    } catch (err) {
      events.push({
        step: 'batch_exception',
        error: err instanceof Error ? err.message : String(err),
      })
      break
    }
  }
  return { removedCount, events }
}

/**
 * Spotify track id'lerini playlist'e ekler, GERÇEK ekleme sonucunu döner.
 * (Eski addTracksToTarget'in Spotify dalı — "34/34 taşındı" yalanı bug'ı
 * 2026-07-13'te bu addedCount ile kapatılmıştı.)
 */
export async function addTracksToSpotify(
  userId: string,
  targetPlaylistId: string,
  trackIds: string[], // spotify track id'leri
): Promise<AddTracksResult> {
  const events: unknown[] = []
  const token = await getSpotifyToken(userId)
  if (!token) return { addedCount: 0, events }

  let addedCount = 0
  // Spotify: batch başına max 100.
  for (let i = 0; i < trackIds.length; i += 100) {
    const batch = trackIds.slice(i, i + 100)
    const uris = batch.map((id) => `spotify:track:${id}`)
    try {
      const res = await fetchWithRetry(`https://api.spotify.com/v1/playlists/${targetPlaylistId}/items`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ uris }),
      })
      if (res.ok) {
        addedCount += batch.length
      } else {
        events.push({ step: 'batch_failed', status: res.status, batchSize: batch.length })
        break
      }
    } catch (err) {
      events.push({ step: 'batch_exception', error: err instanceof Error ? err.message : String(err) })
      break
    }
  }
  return { addedCount, events }
}
