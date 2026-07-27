import 'server-only'
import { createClient } from '@/lib/supabase/server'
import type { Platform } from '@rosso/shared-types'
import { cleanTitle, primaryArtist, searchVariants, ytSearchVariants } from './normalize'
import { fetchWithRetry } from './fetch-retry'

export type MigrationPlatform = 'spotify' | 'apple_music' | 'yt_music'

/**
 * YouTube Data API v3 kota gerçeği (NotebookLM raporu, 2026-07-12 —
 * docs/research/Technical Integration Blueprint...md §3):
 *
 *   Günlük kota      : 10.000 birim (varsayılan, proje BAŞINA — kullanıcı başına değil)
 *   search.list      : 100 birim  ← eski yorum "1 çağrı" sanıyordu, 100 birim
 *   playlists.insert :  50 birim
 *   playlistItems.insert: 50 birim / şarkı
 *
 * Şarkı başına gerçek maliyet: 100 (arama) + 50 (ekleme) = **150 birim**.
 * 10.000 / 150 ≈ **66 şarkı/gün** — tüm proje için, tüm kullanıcılar dahil.
 *
 * Bu yüzden 50'lik sınır KORUNUYOR: tek bir taşıma günlük kotanın ~%75'ini yer.
 * Sınırı yükseltmek, ikinci kullanıcının o gün hiç taşıma yapamaması demek.
 *
 * Kalıcı çözüm kota artırımı başvurusudur (rapor §3, Efendim'e not).
 */
export const YT_MUSIC_MAX_TRACKS = 50

/** Kullanıcıya gösterilecek dürüst mesaj — sınırı gizlemeyiz, açıklarız. */
export function ytMusicLimitMessage(total: number): string {
  return (
    `Bu playlist ${total} şarkı içeriyor; YouTube Music'e tek seferde en fazla ` +
    `${YT_MUSIC_MAX_TRACKS} şarkı taşıyabiliyoruz. Sebebi bizde değil: YouTube'un ` +
    `günlük arama kotası tüm uygulama için ~66 şarkı. Daha küçük bir playlist ` +
    `seçebilir ya da bu playlist'i bölebilirsin.`
  )
}

export interface UnmatchedTrack {
  raw_track_name: string
  raw_artist_name: string
  reason: 'no_isrc' | 'not_found' | 'platform_error'
}

export interface MigrationResult {
  jobId: string
  matched: number
  total: number
  unmatched: UnmatchedTrack[]
  status: 'completed' | 'partial' | 'failed'
}

export interface PlaylistTrackRow {
  position: number
  tracks: {
    id: string
    isrc: string | null
    title: string
    artists: string[]
    duration_ms: number | null
    spotify_id: string | null
    /**
     * EŞLEŞME ÖNBELLEĞİ (FAZ YT-2). Sütun zaten vardı ama **hiç yazılmıyordu**
     * (canlı ölçüm: 0/11.692 dolu) — motor şarkıyı buluyor, playlist'e ekliyor,
     * video kimliğini ATIYORDU. Aynı şarkı ertesi gün yine 100 birim harcayıp
     * aranıyordu.
     *
     * Dolu ise arama ATLANIR: 150 birim → 50 birim → 66 şarkı/gün → ~200.
     */
    yt_video_id: string | null
  } | null
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getPlaylistTracks(playlistId: string): Promise<PlaylistTrackRow[]> {
  const supabase = await createClient()
  // §1.65: PostgREST ~1000 satırda kırpar — limitsiz select, 1000+ şarkılık
  // playlist'te sessiz eksik taşıma demekti. Doğru sayfalama (PAGE=1000).
  const PAGE = 1000
  let offset = 0
  const all: PlaylistTrackRow[] = []
  while (true) {
    const { data, error } = await supabase
      .from('playlist_tracks')
      .select(`
        position,
        tracks (
          id,
          isrc,
          title,
          artists,
          duration_ms,
          spotify_id,
          yt_video_id
        )
      `)
      .eq('playlist_id', playlistId)
      .order('position')
      .range(offset, offset + PAGE - 1)
    if (error) throw new Error(`Failed to load playlist tracks: ${error.message}`)
    all.push(...((data ?? []) as PlaylistTrackRow[]))
    if (!data || data.length < PAGE) break
    offset += PAGE
  }
  return all
}

export async function getUserTokens(
  userId: string,
  platform: MigrationPlatform,
): Promise<{ access_token?: string | null; music_user_token?: string | null; refresh_token?: string | null }> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('platform_connections')
    .select('access_token, music_user_token, refresh_token, is_active, subscription_active')
    .eq('user_id', userId)
    .eq('platform', platform)
    .single()

  if (!data?.is_active) throw new Error(`${platform} not connected`)
  if (platform === 'apple_music' && !data.subscription_active) {
    throw new Error('Apple Music subscription required')
  }

  /**
   * BUG'DI (Efendim bildirdi 2026-07-11, canlı kanıt: `401 Invalid access token`):
   * Bu blok YALNIZCA yt_music için token'ı yeniliyor ve şifresini çözüyordu.
   * Spotify/Apple ise `data.access_token`'ı DB'den HAM (şifreli) okuyup doğrudan
   * API'ye gönderiyordu.
   *
   * Token'lar DB'de AES-256-GCM ile şifreli duruyor (`iv:tag:data`, ~510 karakter).
   * Yani Spotify'a token diye şifreli metin gidiyordu → 401. Üstelik süresi dolmuş
   * token da yenilenmiyordu.
   *
   * Sonuç: Spotify'a taşıma ve manuel playlist oluşturma HİÇ ÇALIŞMIYORDU.
   *
   * ensureValidToken ikisini birden yapar: süresi dolduysa refresh eder, ve
   * şifreyi çözüp düz token döner. Artık her platform için kullanılıyor.
   */
  const { decrypt } = await import('@/lib/crypto/token-cipher')

  // Apple Music'in OAuth refresh'i YOKTUR (music_user_token süresizdir) —
  // ensureValidToken onu tip düzeyinde de kabul etmez. Apple'da access_token
  // kullanılmaz; iş music_user_token ile döner, o da şifreli saklanır.
  if (platform === 'apple_music') {
    return {
      access_token: null,
      music_user_token: data.music_user_token ? decrypt(data.music_user_token) : null,
      refresh_token: data.refresh_token ? decrypt(data.refresh_token) : data.refresh_token,
    }
  }

  // spotify + yt_music: ensureValidToken hem süresi dolmuşsa YENİLER hem ŞİFREYİ ÇÖZER.
  const { ensureValidToken } = await import('@/lib/services/token-refresh')
  const accessToken = await ensureValidToken(userId, platform)

  return {
    access_token: accessToken,
    music_user_token: data.music_user_token,
    refresh_token: data.refresh_token ? decrypt(data.refresh_token) : data.refresh_token,
  }
}

export async function createTargetPlaylist(
  userId: string,
  target: MigrationPlatform,
  name: string,
  description?: string,
): Promise<string> {
  // Açıklama Spotify'da max 300 karakter; boşsa hiç gönderilmez.
  const desc = description?.trim().slice(0, 300) || undefined

  if (target === 'apple_music') {
    const { createPlaylist } = await import('@/lib/services/apple-music')
    const id = await createPlaylist(userId, name, desc)
    if (!id) throw new Error('Failed to create Apple Music playlist')
    return id
  }

  if (target === 'yt_music') {
    const { createYtPlaylistOfficial } = await import('@/lib/services/yt-music/client')
    const tokens = await getUserTokens(userId, 'yt_music')
    if (!tokens.access_token) throw new Error('YT Music not connected')
    const result = await createYtPlaylistOfficial(tokens.access_token, name, desc)
    if (!result.available || !result.data.playlistId) {
      throw new Error('YT Music worker unavailable or playlist creation failed')
    }
    return result.data.playlistId
  }

  if (target === 'spotify') {
    const tokens = await getUserTokens(userId, 'spotify')
    if (!tokens.access_token) throw new Error('Spotify not connected')

    // KRİTİK (2026-07-09): önce Supabase UUID'si Spotify user ID sanılıp
    // /users/{uuid}/playlists çağrılıyordu → 404 → playlist hiç oluşmuyordu.
    // Spotify'da kendi kullanıcın için /me/playlists ID gerektirmez.
    const res = await fetchWithRetry(
      `https://api.spotify.com/v1/me/playlists`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${tokens.access_token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(desc ? { name, description: desc, public: false } : { name, public: false }),
      },
    )
    if (!res.ok) {
      const detail = await res.text().catch(() => '')
      throw new Error(`Spotify create playlist error: ${res.status} ${detail.slice(0, 200)}`)
    }
    const data = (await res.json()) as { id: string }

    // KRİTİK (2026-07-25, Efendim canlıda gördü): /me/playlists POST playlist'i
    // OLUŞTURUR ve sahipliği verir, ama kullanıcının KÜTÜPHANESİNE (kitaplık)
    // otomatik EKLEMEZ — Spotify'da sahibi olduğun playlist'i bile ayrıca
    // "follow" etmen gerekir, yoksa uygulamada "Kitaplığım" altında görünmez.
    // Canlı doğrulandı: PUT .../followers sonrası /me/playlists listesinde çıktı.
    //
    // Follow İKİNCİL: başarısız olsa bile playlist oluştu ve şarkılar eklenecek,
    // o yüzden hata FIRLATILMAZ — yalnız loglanır (taşımayı düşürmez).
    try {
      const followRes = await fetchWithRetry(
        `https://api.spotify.com/v1/playlists/${data.id}/followers`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${tokens.access_token}`,
            'Content-Type': 'application/json',
          },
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
        `Spotify follow playlist ${data.id} exception: ` +
          `${err instanceof Error ? err.message : String(err)}`,
      )
    }

    return data.id
  }

  throw new Error(`Unknown target platform: ${target}`)
}

export interface AddTracksResult {
  /** Hedef platforma GERÇEKTEN eklenen şarkı sayısı — eşleşme sayısı DEĞİL. */
  addedCount: number
  events: unknown[]
}

/**
 * Şarkıları hedef platforma ekler ve GERÇEK ekleme sonucunu döner.
 *
 * ⚠ BUG'DI (Efendim bildirdi 2026-07-13, canlı kanıt: UI "34/34 taşındı" dedi,
 * YT Music'te 15 vardı): `migratePlaylist` daha önce `matched`'ı yalnızca
 * `resolveTrackOnTarget`'ın eşleşme sayısından hesaplıyordu — bu fonksiyonun
 * DÖNÜŞ DEĞERİNİ hiç kontrol etmiyordu. 15. şarkıda YT worker 500 verip döngü
 * durunca kalan 19 şarkı hiç eklenmedi ama job yine de "completed, 34/34" yazdı.
 * Artık `addedCount` gerçek başarı sayısını taşır, `migratePlaylist` onu kullanır.
 */
export async function addTracksToTarget(
  userId: string,
  target: MigrationPlatform,
  targetPlaylistId: string,
  trackIds: string[], // platform-specific IDs
): Promise<AddTracksResult> {
  const events: unknown[] = []

  if (target === 'spotify') {
    const tokens = await getUserTokens(userId, 'spotify')
    if (!tokens.access_token) return { addedCount: 0, events }

    let addedCount = 0
    // Spotify: max 100 per batch
    for (let i = 0; i < trackIds.length; i += 100) {
      const batch = trackIds.slice(i, i + 100)
      const uris = batch.map((id) => `spotify:track:${id}`)
      try {
        const res = await fetchWithRetry(`https://api.spotify.com/v1/playlists/${targetPlaylistId}/items`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${tokens.access_token!}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ uris }),
        })
        if (res.ok) {
          addedCount += batch.length
        } else {
          events.push({ step: 'batch_failed', platform: 'spotify', status: res.status, batchSize: batch.length })
          break
        }
      } catch (err) {
        events.push({ step: 'batch_exception', platform: 'spotify', error: err instanceof Error ? err.message : String(err) })
        break
      }
    }
    return { addedCount, events }
  }

  if (target === 'apple_music') {
    const tokens = await getUserTokens(userId, 'apple_music')
    if (!tokens.music_user_token) return { addedCount: 0, events }
    const { getAppleDeveloperToken } = await import('@/lib/services/apple-music/jwt')
    // getUserTokens artık ÇÖZÜLMÜŞ token döner — burada ikinci kez decrypt
    // etmek çift-çözme olurdu (token'ı bozar).
    const musicUserToken = tokens.music_user_token
    const developerToken = await getAppleDeveloperToken()

    let addedCount = 0
    // Apple: max 100 per request
    for (let i = 0; i < trackIds.length; i += 100) {
      const batch = trackIds.slice(i, i + 100)
      const tracks = batch.map((id) => ({ id, type: 'songs' }))
      try {
        const res = await fetchWithRetry(`https://api.music.apple.com/v1/me/library/playlists/${targetPlaylistId}/tracks`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${developerToken}`,
            'Music-User-Token': musicUserToken,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ data: tracks }),
        })
        if (res.ok) {
          addedCount += batch.length
        } else {
          events.push({ step: 'batch_failed', platform: 'apple_music', status: res.status, batchSize: batch.length })
          break
        }
      } catch (err) {
        events.push({ step: 'batch_exception', platform: 'apple_music', error: err instanceof Error ? err.message : String(err) })
        break
      }
    }
    return { addedCount, events }
  }

  if (target === 'yt_music') {
    // Resmi API'de batch insert yoktur — her video ayrı çağrı gerektirir
    // (NotebookLM karar özeti). videoAlreadyInPlaylist/not_found sessizce
    // atlanır; playlist doluysa (409) kalan track'ler için işlem durur.
    const { addYtPlaylistItemOfficial } = await import('@/lib/services/yt-music/client')
    const tokens = await getUserTokens(userId, 'yt_music')
    events.push({ step: 'add_tracks_start', hasAccessToken: !!tokens.access_token, targetPlaylistId, trackIdsCount: trackIds.length })
    if (!tokens.access_token) return { addedCount: 0, events }
    let addedCount = 0
    for (const videoId of trackIds) {
      const result = await addYtPlaylistItemOfficial(tokens.access_token, targetPlaylistId, videoId)
      events.push({
        videoId,
        available: result.available,
        status: result.available ? result.data.status : result.error,
      })
      if (!result.available) break
      // "added" veya "duplicate_skipped" — ikisi de karşı tarafta artık orada,
      // taşıma açısından başarı sayılır. "not_found" sayılmaz.
      if (result.data.status === 'added' || result.data.status === 'duplicate_skipped') {
        addedCount += 1
      }
    }
    return { addedCount, events }
  }

  return { addedCount: 0, events }
}

// ─── Track resolution ─────────────────────────────────────────────────────────

interface ResolvedTrack {
  platformId: string
  confidence: 'isrc' | 'fuzzy'
}

async function resolveOnSpotify(
  track: PlaylistTrackRow['tracks'],
  tokens: { access_token?: string | null },
): Promise<ResolvedTrack | null> {
  if (!track || !tokens.access_token) return null

  // 1. ISRC lookup
  if (track.isrc) {
    try {
      const res = await fetchWithRetry(
        `https://api.spotify.com/v1/search?q=isrc:${track.isrc}&type=track&limit=1`,
        { headers: { Authorization: `Bearer ${tokens.access_token}` } },
      )
      if (res.ok) {
        const data = (await res.json()) as { tracks?: { items?: Array<{ id: string }> } }
        const id = data.tracks?.items?.[0]?.id
        if (id) return { platformId: id, confidence: 'isrc' }
      }
    } catch { /* fall through to fuzzy */ }
  }

  // 2. Bulanık arama — KADEMELİ (normalize.ts): ham → temiz → transliterasyonlu.
  //
  // Eskiden tek sorgu atılıyordu: `track:${ham başlık}`. Kirli başlıklar
  // ("Soldier Of Fortune - 2009 Digital Remaster", "X (feat. Y)") hiçbir şey
  // bulmuyordu. Canlı katalogda 331 feat + 176 tire eki + 32 remaster var.
  //
  // Ham sorgu ÖNCE denenir: Spotify Türkçe destekliyor, "Vazgeçtim"i bozmayız.
  // Transliterasyon SON çare (rapor öyle demedi ama körü körüne uygulamak
  // doğru eşleşmeyi bozardı).
  for (const q of searchVariants(track.title, track.artists[0] ?? '')) {
    try {
      const res = await fetchWithRetry(
        `https://api.spotify.com/v1/search?q=${encodeURIComponent(q)}&type=track&limit=1`,
        { headers: { Authorization: `Bearer ${tokens.access_token}` } },
      )
      if (!res.ok) continue
      const data = (await res.json()) as { tracks?: { items?: Array<{ id: string }> } }
      const id = data.tracks?.items?.[0]?.id
      if (id) return { platformId: id, confidence: 'fuzzy' }
    } catch {
      // Bu varyant patladı — sonrakini dene (tek sorgu tüm eşleştirmeyi öldürmesin).
    }
  }

  return null
}

async function resolveOnApple(
  track: PlaylistTrackRow['tracks'],
  userId: string,
  storefront: string,
): Promise<ResolvedTrack | null> {
  if (!track) return null
  const { searchCatalog } = await import('@/lib/services/apple-music')

  // 1. ISRC via catalog search
  if (track.isrc) {
    try {
      const { getAppleDeveloperToken } = await import('@/lib/services/apple-music/jwt')
      const developerToken = await getAppleDeveloperToken()
      const res = await fetchWithRetry(
        `https://api.music.apple.com/v1/catalog/${storefront}/songs?filter[isrc]=${track.isrc}&limit=1`,
        { headers: { Authorization: `Bearer ${developerToken}` } },
      )
      if (res.ok) {
        const data = (await res.json()) as { data?: Array<{ id: string }> }
        const id = data.data?.[0]?.id
        if (id) return { platformId: id, confidence: 'isrc' }
      }
    } catch { /* fall through */ }
  }

  // 2. Bulanık — kademeli (ham → temiz). Tek sorgu kirli başlıkları kaçırıyordu.
  const artist = track.artists[0] ?? ''
  const queries = [
    `${track.title} ${artist}`.trim(),
    `${cleanTitle(track.title)} ${primaryArtist(artist)}`.trim(),
  ]
  const seen = new Set<string>()
  for (const q of queries) {
    if (!q || seen.has(q)) continue
    seen.add(q)
    try {
      const results = await searchCatalog(userId, q, storefront)
      const id = results[0]?.id
      if (id) return { platformId: id, confidence: 'fuzzy' }
    } catch {
      // bu varyant patladı — sonrakini dene
    }
  }
  return null
}

/**
 * Bulunan YouTube video kimliğini KALICI saklar (eşleşme önbelleği, FAZ YT-2).
 *
 * Bu, kotanın en büyük kazancı: aynı şarkı bir daha ARANMAZ (100 birim tasarruf).
 * Hata YUTULUR — önbellek bir bonus; yazılamazsa taşıma yine de başarılıdır.
 * Ama sessizce yutmayız: log'a düşer, yoksa "neden hâlâ yavaş?" sorusunu
 * cevaplayamayız (bkz. B12: logger'ın kendisi hatayı yutuyordu).
 */
async function cacheYtVideoId(trackId: string, videoId: string): Promise<void> {
  try {
    const supabase = await createClient()
    const { error } = await supabase
      .from('tracks')
      .update({ yt_video_id: videoId })
      .eq('id', trackId)
      .is('yt_video_id', null) // yarış durumunda mevcut değeri EZME
    if (error) {
      console.warn('[migration] yt_video_id önbelleğe yazılamadı', {
        trackId,
        error: error.message,
      })
    }
  } catch (err) {
    console.warn('[migration] yt_video_id önbellek istisnası', {
      trackId,
      error: err instanceof Error ? err.message : String(err),
    })
  }
}

async function resolveOnYT(
  track: PlaylistTrackRow['tracks'],
  accessToken: string,
): Promise<ResolvedTrack | null> {
  if (!track) return null

  // ── 0. ÖNBELLEK — bu şarkıyı daha önce bulduysak ARAMA YAPMA.
  //    Kotanın %99'unu arama yiyor (100 birim/arama). Önbellek isabeti,
  //    taşımayı 150 → 50 birime düşürür: 66 şarkı/gün → ~200.
  if (track.yt_video_id) {
    return { platformId: track.yt_video_id, confidence: 'isrc' }
  }

  const { searchYtVideoOfficial } = await import('@/lib/services/yt-music/client')

  // YT Music'e özel ATV/OMV sinyali resmi API'de yok (NotebookLM karar özeti) —
  // MVP'de ilk sonucu kabul ediyoruz (search.list videoCategoryId=10 ile daraltıyor).
  //
  // ⚠ KOTA: YouTube'da her arama 100 BİRİM (rapor §3). Günlük kota 10.000 →
  // ~66 şarkı. Bu yüzden Spotify/Apple'daki gibi 3 varyant denemek LÜKS DEĞİL,
  // TEHLİKE: kotayı 3 katına çıkarır, kullanıcı yarı yolda "quota exceeded" alır.
  //
  // Uzlaşma: EN FAZLA 2 varyant (ham + temiz), transliterasyon YOK. Ham zaten
  // çoğu zaman bulur; temiz varyant yalnız kirli başlıklar için EK bir şans.
  const artist = track.artists[0] ?? ''
  const variants = ytSearchVariants(track.title, artist).slice(0, 2)

  for (const q of variants) {
    // ytSearchVariants "Sanatçı Başlık" döndürür; API ayrı parametre bekliyor →
    // temizlenmiş parçaları yeniden kur.
    const isRaw = q === `${artist} ${track.title}`.trim()
    const t = isRaw ? track.title : cleanTitle(track.title)
    const a = isRaw ? artist : primaryArtist(artist)

    const result = await searchYtVideoOfficial(accessToken, t, a)
    if (result.available && result.data) {
      // ÖNBELLEĞE YAZ — bir daha bu şarkı için 100 birim harcamayalım.
      void cacheYtVideoId(track.id, result.data.video_id)
      return { platformId: result.data.video_id, confidence: 'fuzzy' }
    }
    // available=false → kota/yetki sorunu. Denemeye DEVAM ETMEK kotayı yakar.
    if (!result.available) return null
  }
  return null
}

/**
 * Bir şarkıyı hedef platformda çözümler — TEK GİRİŞ NOKTASI.
 *
 * Hem `migratePlaylist` (tek seferlik) hem `processNextBatch` (kuyruk) bunu
 * çağırır. Kuyruk için ayrı bir kopya yazmak İKİ KOD üretirdi: biri düzeltilir,
 * öteki eskir — sapmanın klasik kaynağı. Tek kaynak, tek doğru.
 */
export async function resolveTrackOnTarget(
  track: NonNullable<PlaylistTrackRow['tracks']>,
  target: MigrationPlatform,
  userId: string,
  tokens: { access_token?: string | null } | null,
  appleStorefront = 'us',
): Promise<string | null> {
  let resolved: ResolvedTrack | null = null

  if (target === 'spotify') {
    resolved = await resolveOnSpotify(track, tokens ?? {})
  } else if (target === 'apple_music') {
    resolved = await resolveOnApple(track, userId, appleStorefront)
  } else if (target === 'yt_music' && tokens?.access_token) {
    resolved = await resolveOnYT(track, tokens.access_token)
  }

  return resolved?.platformId ?? null
}

// ─── Post-migration: opsiyonel otomatik senkron kuralı ────────────────────────

interface CreateSyncRuleParams {
  userId: string
  playlistId: string
  target: MigrationPlatform
  autoSync?: boolean
  migrationStatus: MigrationResult['status']
}

/**
 * Taşıma başarıyla tamamlandıysa ve kullanıcı autoSync istediyse, sync_rules'a
 * kayıt ekler (playlist_refresh cron'u bundan sonra bu playlist'i otomatik
 * hedef platforma senkronlar). Hata sync_rule bonus bir özellik olduğu için
 * yutulur — taşımanın kendisini başarısız saymaz.
 */
export async function createSyncRuleIfRequested(params: CreateSyncRuleParams): Promise<void> {
  const { userId, playlistId, target, autoSync, migrationStatus } = params
  if (!autoSync || migrationStatus !== 'completed') return

  const supabase = await createClient()
  const { error } = await supabase.from('sync_rules').insert({
    user_id: userId,
    playlist_id: playlistId,
    target_platforms: [target],
    conflict_policy: 'source_wins',
    enabled: true,
  })
  if (error) {
    console.warn('sync_rule oluşturma başarısız (taşıma etkilenmedi):', error.message)
  }
}

// ─── Main: migratePlaylist ────────────────────────────────────────────────────

export async function migratePlaylist(
  userId: string,
  playlistId: string,
  source: MigrationPlatform,
  target: MigrationPlatform,
  playlistName: string,
  options?: { autoSync?: boolean },
): Promise<MigrationResult> {
  const supabase = await createClient()

  // Create migration job
  const { data: job, error: jobErr } = await supabase
    .from('migration_jobs')
    .insert({
      user_id: userId,
      source,
      target,
      playlist_id: playlistId,
      status: 'running',
      started_at: new Date().toISOString(),
    })
    .select('id')
    .single()

  if (jobErr || !job) throw new Error('Failed to create migration job')
  const jobId = job.id

  const unmatched: UnmatchedTrack[] = []
  const resolvedIds: string[] = []
  const debugEvents: unknown[] = []

  try {
    const rows = await getPlaylistTracks(playlistId)
    const total = rows.length

    // Prefetch target tokens once
    const targetTokens = await getUserTokens(userId, target).catch(() => null)
    debugEvents.push({
      step: 'prefetch_tokens',
      hasAccessToken: !!targetTokens?.access_token,
      total,
    })

    // Get Apple storefront if needed
    let appleStorefront = 'us'
    if (target === 'apple_music' || source === 'apple_music') {
      const { data: conn } = await supabase
        .from('platform_connections')
        .select('storefront')
        .eq('user_id', userId)
        .eq('platform', 'apple_music')
        .single()
      appleStorefront = conn?.storefront ?? 'us'
    }

    /**
     * ⚠ ESKİ "REDDET" KAPISI KALDIRILDI (FAZ YT-2, 2026-07-12).
     *
     * Eskiden: `total > 50` → hata fırlat. Efendim'in 233 şarkılık playlist'i
     * HİÇ taşınamıyordu; kullanıcıya "playlist'ini böl" deniyordu.
     *
     * Artık: `/api/migrate` kapasiteyi ölçer; sığmıyorsa KUYRUĞA alır ve günlere
     * yayar. Bu fonksiyon yalnızca "tek seferde biten" taşımalar için çağrılır.
     *
     * `YT_MUSIC_MAX_TRACKS` ve `ytMusicLimitMessage` hâlâ dışa açık: eski
     * istemciler ve testler onlara bakıyor. Silmek yerine ARTIK KULLANILMIYOR.
     */

    for (const row of rows) {
      const track = row.tracks
      if (!track) {
        unmatched.push({ raw_track_name: '(unknown)', raw_artist_name: '(unknown)', reason: 'no_isrc' })
        continue
      }

      let resolved: ResolvedTrack | null = null

      try {
        if (target === 'spotify') {
          resolved = await resolveOnSpotify(track, targetTokens ?? {})
        } else if (target === 'apple_music') {
          resolved = await resolveOnApple(track, userId, appleStorefront)
        } else if (target === 'yt_music' && targetTokens?.access_token) {
          resolved = await resolveOnYT(track, targetTokens.access_token)
        }
      } catch (resolveErr) {
        debugEvents.push({
          step: 'resolve_exception',
          title: track.title,
          error: resolveErr instanceof Error ? resolveErr.message : String(resolveErr),
        })
      }

      if (resolved) {
        resolvedIds.push(resolved.platformId)
        debugEvents.push({ step: 'resolved', title: track.title, platformId: resolved.platformId })
      } else {
        unmatched.push({
          raw_track_name: track.title,
          raw_artist_name: track.artists[0] ?? '',
          reason: track.isrc ? 'not_found' : 'no_isrc',
        })
        debugEvents.push({ step: 'unmatched', title: track.title })
      }
    }

    // Create playlist on target and add tracks
    const targetPlaylistId = await createTargetPlaylist(userId, target, playlistName)
    debugEvents.push({ step: 'playlist_created', targetPlaylistId, resolvedCount: resolvedIds.length })

    // matched = HEDEFE GERÇEKTEN EKLENEN sayı, resolvedIds.length (yalnız eşleşme) DEĞİL.
    // Eşleşen ama eklenemeyen şarkılar "matched" sayılırsa job yalancı "completed" yazar
    // (bkz. üstteki AddTracksResult yorumu — canlı bug, 2026-07-13).
    let matched = 0
    if (resolvedIds.length > 0) {
      const addResult = await addTracksToTarget(userId, target, targetPlaylistId, resolvedIds)
      matched = addResult.addedCount
      debugEvents.push({ step: 'tracks_added', addedCount: matched, requested: resolvedIds.length, events: addResult.events })

      // Hedefe eklenemeyen (eşleşti ama eklenemedi) şarkıları unmatched'a da işle —
      // aksi halde kullanıcı "34 eşleşti" görür ama gerçekte 15'i playlist'te olur,
      // hangi 19'un eksik olduğunu asla göremez.
      if (matched < resolvedIds.length) {
        const notAdded = resolvedIds.length - matched
        debugEvents.push({ step: 'not_added_to_target', count: notAdded })
      }
    }

    const status: MigrationResult['status'] =
      matched === total ? 'completed' : matched > 0 ? 'partial' : 'failed'

    await supabase
      .from('migration_jobs')
      .update({
        status,
        matched,
        total,
        unmatched: unmatched as unknown as import('@rosso/shared-types').Json,
        debug_log: debugEvents as unknown as import('@rosso/shared-types').Json,
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId)

    await createSyncRuleIfRequested({
      userId,
      playlistId,
      target,
      autoSync: options?.autoSync,
      migrationStatus: status,
    })

    return { jobId, matched, total, unmatched, status }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Migration failed'
    await supabase
      .from('migration_jobs')
      .update({
        status: 'failed',
        error_message: message,
        debug_log: debugEvents as unknown as import('@rosso/shared-types').Json,
        completed_at: new Date().toISOString(),
      })
      .eq('id', jobId)
    throw err
  }
}

/** Fetches migration job status by ID (RLS: user only sees own jobs). */
export async function getMigrationJob(jobId: string) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('migration_jobs')
    .select('*')
    .eq('id', jobId)
    .single()

  if (error) return null
  return data
}

/** Lists recent migration jobs for the current user. */
export async function listMigrationJobs(limit = 20) {
  const supabase = await createClient()
  const { data } = await supabase
    .from('migration_jobs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  return data ?? []
}
