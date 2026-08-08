import 'server-only'
import { createClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'
import { getPhaseState } from '@/lib/phase/read'

/**
 * FAZ 7 (B21) — Playlist öneri motoru.
 *
 * "Bu listeyi sevdiysen, zaten sevdiğin şu şarkılar da buraya ait." + (v1.1,
 * 2026-07-18) "sevdiğin sanatçıların henüz keşfetmediğin şarkıları."
 *
 * 1. öncelik: kullanıcının KENDİ dinleme geçmişinden, playlist DNA'sına uyan
 * şarkılar (kanıtlı zemin — audio-feature yok, uydurma öneri yapmıyoruz).
 * 2. öncelik (v1, katalog-sınırlı): playlist'in top sanatçılarının, kullanıcının
 * hiç dinlemediği ama `tracks` kataloğunda zaten var olan başka şarkıları —
 * `reason: 'artist_discovery'` ile işaretlenir, skoru her zaman 1. önceliğin
 * altında kalır.
 *
 * Skor = (IDF ağırlıklı tür yakınlığı) × ln(1 + çalma sayısı), sanatçı başına 1.
 *
 * P0.6 (2026-07-30) — **Faz 2 yolu:** kullanıcının ZIP'i yoksa yukarıdaki iki
 * öncelik de çalışmaz (ikisi de kendi dinleme geçmişini okur). O durumda
 * `mode: 'catalog'` kullanılır: havuz global `tracks`, skor yalnız playlist
 * DNA'sından (tür IDF + sanatçı + dönem + dil), `playCount` her zaman 0.
 * Efendim'in kararı: *"genel katalog üstünden öneri... dinleme sayısı gözükmez
 * çünkü zipi yokmuş gibi davranıyoruz."*
 *
 * Ayrıntı: migration 0064, 0114, **0153**.
 */

export interface PlaylistRecommendation {
  trackId: string
  title: string
  artists: string[]
  album: string | null
  spotifyId: string | null
  genres: string[]
  playCount: number
  /**
   * 'loved' = zaten dinlediğin · 'artist_discovery' = sevdiğin sanatçının
   * keşfetmediğin şarkısı · 'catalog' = **Faz 2**, global katalogdan tür/dil
   * yakınlığıyla seçildi (kullanıcının geçmişi hiç okunmadı → `playCount` 0,
   * UI "N kez dinledin" GÖSTERMEZ).
   */
  reason: 'loved' | 'artist_discovery' | 'catalog'
}

/**
 * P0.6 — Öneri modu.
 *   'personal' = kullanıcının kendi dinleme geçmişinden (Faz 3+).
 *   'catalog'  = global katalogdan, playlist DNA'sına göre (Faz 2 — ZIP yok).
 * Ayrıntı: migration 0153.
 */
export type RecommendationMode = 'personal' | 'catalog'

/**
 * Kullanıcının fazına göre doğru öneri modunu döner — çağıranlar faz mantığını
 * kendi başına kurmasın (iki yerde tekrarlanıyordu: sayfa + refresh action).
 * Faz 3+ kendi geçmişini okuyabilir → 'personal'; Faz 2 → 'catalog'.
 */
export async function getRecommendationMode(userId: string): Promise<RecommendationMode> {
  const { capabilities } = await getPhaseState(userId)
  return capabilities.canSeeHistory ? 'personal' : 'catalog'
}

/**
 * Öneri paketi (`playlist_reco_pkg`, migration 0173). Paket yoksa `null`.
 *
 * ÖNCESİ: `get_playlist_recommendations` — kimlikli ölçüm (2026-08-01)
 * **5979 ms · tekrar 6163 ms**. Soğuk başlangıç DEĞİL: iki koşumda da aynı,
 * yani kalıcı maliyet. Aşama 3'ün en büyük tek kazancı.
 * SONRASI: tek `select` → **0,081 ms** · buffer 2 · `Index Scan`.
 *
 * ⚠ YALNIZ `personal` mod. `catalog` (Faz 2) RPC'de kalır — o modda
 * kullanıcının kendi geçmişi okunmadığı için sorgu zaten ucuz, üstelik Faz 2
 * kullanıcısı ZIP yükleyince Faz 3'e geçip paket alacak.
 *
 * ⚠ Paket yalnız **son 30 günde açılmış** playlist'ler için üretilir
 * (Efendim kararı: 113 playlist × 6 sn = 11 dk yerine ~90 sn). Hiç açılmamış
 * playlist'te `null` döner → çağıran *"hazırlanıyor"* gösterir; kullanıcı
 * girdiği an `touchPlaylistViewed` damgayı yazar, ertesi gece paket gelir.
 */
export async function getPlaylistRecommendationPackage(
  userId: string,
  playlistId: string,
  limit = 5,
): Promise<PlaylistRecommendation[] | null> {
  try {
    const supabase = await createClient()
    // NOT: tablo migration 0173 ile eklendi; üretilmiş tip dosyası henüz
    // tanımıyor — diğer paket okumalarıyla aynı desen.
    const { data, error } = await (
      supabase.from as unknown as (t: string) => {
        select: (c: string) => {
          eq: (c: string, v: unknown) => {
            eq: (c: string, v: unknown) => {
              maybeSingle: () => Promise<{
                data: {
                  payload: Array<{
                    track_id: string
                    title: string
                    artists: string[] | null
                    album: string | null
                    spotify_id: string | null
                    genres: string[] | null
                    play_count: number
                    reason: string
                  }>
                } | null
                error: unknown
              }>
            }
          }
        }
      }
    )('playlist_reco_pkg')
      .select('payload')
      .eq('user_id', userId)
      .eq('playlist_id', playlistId)
      .maybeSingle()

    if (error) throw error
    if (!data) return null // paket YOK → "hazırlanıyor"

    // Paket 20 tutar (havuz); çağıran `limit` kadarını alır.
    // Eşleme RPC yoluyla BİREBİR aynı — ayrışırsa aynı öneri iki yüzeyde
    // farklı sebeple görünür.
    return (data.payload ?? []).slice(0, limit).map((r) => ({
      trackId: r.track_id,
      title: r.title,
      artists: r.artists ?? [],
      album: r.album,
      spotifyId: r.spotify_id,
      genres: r.genres ?? [],
      playCount: r.play_count,
      reason:
        r.reason === 'artist_discovery'
          ? 'artist_discovery'
          : r.reason === 'catalog'
            ? 'catalog'
            : 'loved',
    }))
  } catch (err) {
    void systemLog({
      operation: 'playlist_recommendations',
      userId,
      severity: 'warn',
      errorCode: 'reco_package_read_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
      relatedId: playlistId,
    })
    return null
  }
}

/**
 * Playlist detayı açıldığında son-görüntülenme damgası yazar (migration 0172).
 *
 * ⚠ Bu damga `playlist_reco_pkg` cron'unun aday süzgeci: yalnız son 30 günde
 * açılmış playlist'lere paket üretilir (Efendim kararı — 113 playlist × 6 sn
 * = 11 dakika yerine ~90 saniye).
 *
 * FIRE-AND-FORGET: sayfayı ASLA bloklamaz, hata yutulur. Damga yazılamazsa
 * en kötü ihtimalle paket bir gece gecikir — sayfa yine açılır.
 * IDOR koruması DB tarafında (`auth.uid()` eşleşmesi, 0172).
 */
export async function touchPlaylistViewed(playlistId: string): Promise<void> {
  try {
    const supabase = await createClient()
    // NOT: RPC migration 0172 ile eklendi; üretilmiş tip dosyası henüz
    // tanımıyor (`db:types` güvenilmez — bkz. lib/phase/read.ts notu).
    await (supabase.rpc as unknown as (
      fn: string,
      args: Record<string, unknown>,
    ) => Promise<unknown>)('touch_playlist_viewed', { p_playlist_id: playlistId })
  } catch {
    // Sessiz: damga kozmetik değil ama kritik de değil (paket bir gece gecikir).
  }
}

/**
 * ⚠ 2026-08-01 (paket #7): `personal` mod SAYFASI artık bunu ÇAĞIRMIYOR —
 * `getPlaylistRecommendationPackage` kullanıyor.
 *
 * Bu fonksiyon **paket üreticisinin dayandığı RPC'yi** sarmalıyor ve şunlar
 * için DURUYOR: Faz 2 (`catalog` modu) + "yenile" aksiyonu
 * (`recommendations-action.ts`, kullanıcı isteğiyle taze havuz çeker).
 *
 * Silmeden önce `grep` ile tüm çağıranlar aranmalı (§12.3).
 */
export async function getPlaylistRecommendations(
  userId: string,
  playlistId: string,
  limit = 5,
  mode: RecommendationMode = 'personal',
): Promise<PlaylistRecommendation[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_playlist_recommendations', {
      p_user_id: userId,
      p_playlist_id: playlistId,
      p_limit: limit,
      p_mode: mode,
    })
    if (error) throw error

    return (data ?? []).map((r) => ({
      trackId: r.track_id,
      title: r.title,
      artists: r.artists ?? [],
      album: r.album,
      spotifyId: r.spotify_id,
      genres: r.genres ?? [],
      playCount: r.play_count,
      reason:
        r.reason === 'artist_discovery'
          ? 'artist_discovery'
          : r.reason === 'catalog'
            ? 'catalog'
            : 'loved',
    }))
  } catch (err) {
    // Öneriler süs; patlarsa sayfa yine açılmalı. Ama sessizce yutmuyoruz (B19) —
    // bölüm sürekli boş görünürse nedenini burada bulacağız.
    void systemLog({
      operation: 'playlist_recommendations',
      userId,
      severity: 'warn',
      errorCode: 'recommendations_failed',
      errorMessage: err instanceof Error ? err.message : String(err),
      relatedId: playlistId,
    })
    return []
  }
}
