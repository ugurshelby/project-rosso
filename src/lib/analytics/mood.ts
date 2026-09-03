import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { MOOD_TINTS } from '@/lib/mood-tints'

/**
 * FAZ MOOD (Efendim 2026-07-26): his/an bazlı öneri playlist'leri.
 * mood_playlist RPC'sine (migration 0137) bağlanır. 5 sabit mood, içerik kişisel.
 */

export type MoodKey =
  | 'gece3'
  | 'gecesurus'
  | 'gunduz'
  | 'sabah'
  | 'odak'
  | 'su_siralar'
  | 'dagittik_galiba'
  | 'takinti'
  | 'kesif'
  | 'arsiv'

/**
 * Mood playlist uzunluğu — **ürün kararı** (Efendim, 2026-07-30):
 * *"Rosso'nun kullanıcıya hazırladığı bu playlist'lerin her birinin 50 adet
 * olmasını istiyorum."*
 *
 * Tazelik sınıfı **D · Sabit** (belge §Çerçeve): hiç değişmez, kodda durur.
 *
 * Öncesinde iki farklı değer vardı — liste sayfası 30, detay 40 — yani aynı
 * mood iki yerde iki farklı uzunlukta görünüyordu. Tek sabit bunu bitirir.
 *
 * ⚠ Bu bir ÜST SINIR: `mood_playlist` yeterli veri yoksa daha az döndürür.
 * Ölçüm (2026-07-30, gerçek kullanıcılar): çoğu mood 50, ama biri 32 ve 47;
 * dinlemesi az kullanıcılarda 0–1. Bu yüzden arayüzde "50 şarkı" diye SABİT
 * yazılmaz — gösterilen sayı her zaman gerçek sonuçtan gelir.
 */
export const MOOD_TRACK_LIMIT = 50

export interface MoodDef {
  key: MoodKey
  emoji: string
  title: string
  /** Kişisel dokunuş — "dinleyen insanı anlatır". */
  tagline: string
  /** Mood atmosfer rengi — SVG kapağın baskın tonuyla uyumlu, hero'yu yıkar. */
  tint: string
}

/**
 * Mood iskelesi (içerik kişiye özel gelir). Sıra = UI sırası.
 *
 * 2026-08-11 gece oturumu (Efendim: "karakteristik 10 adet playlist
 * belirlemen... 10 çeşit rosso listesi olacak"): kataloğu 10'a tamamladı.
 *
 * ⚠ `gece3` ve `gecesurus` SAAT ÇAKIŞMASI DÜZELTİLDİ (migration 0271):
 *   ölçüldü, eski hâlde 00-04 aralığı iki mood'da da ortaktı — kullanıcı
 *   "benzer" hissediyordu (Efendim'in eleştirisi). Artık gece3 01-05,
 *   gecesurus 21-23, ortak saat yok.
 *
 * Davranışsal anlar (tür/saat filtresi değil):
 *   `su_siralar`      — RECENCY, son 30 gün.
 *   `dagittik_galiba` — genre_mood_weight('sad') ağırlıklı (A13.1 haritası).
 *   `takinti`         — ham tekrar sayısı, tüm zaman.
 *   `kesif`           — son 60 günde ilk kez dinlenen sanatçılar.
 *   `arsiv`           — eskiden yoğun, 180+ gündür sessiz.
 */
export const MOODS: MoodDef[] = [
  { key: 'gece3', emoji: '🌙', title: 'Three AM', tagline: 'The sound of the hours when sleep will not come and the world has gone quiet.', tint: MOOD_TINTS.gece3 },
  { key: 'gecesurus', emoji: '🏎️', title: 'Night Drive', tagline: 'Windows down, the city behind you — music for clearing your head.', tint: MOOD_TINTS.gecesurus },
  { key: 'su_siralar', emoji: '📍', title: 'Lately', tagline: 'The songs you have been circling back to these past weeks.', tint: MOOD_TINTS.su_siralar },
  { key: 'gunduz', emoji: '🥊', title: 'Day Fuel', tagline: 'Hard pieces that lift your energy in the middle of the day.', tint: MOOD_TINTS.gunduz },
  { key: 'sabah', emoji: '🌅', title: 'Morning', tagline: 'Beside the first coffee, a soft way into the day.', tint: MOOD_TINTS.sabah },
  { key: 'odak', emoji: '🎯', title: 'Focus', tagline: 'No lyrics, nothing to pull you away; just you and the work.', tint: MOOD_TINTS.odak },
  { key: 'takinti', emoji: '🔁', title: 'On Repeat', tagline: 'Those songs you hit again without getting tired of them.', tint: MOOD_TINTS.takinti },
  { key: 'dagittik_galiba', emoji: '🌧️', title: 'We Fell Apart', tagline: 'The songs your hands go to when something in you tightens.', tint: MOOD_TINTS.dagittik_galiba },
  { key: 'kesif', emoji: '🧭', title: 'Discovery', tagline: 'New voices you have met lately.', tint: MOOD_TINTS.kesif },
  { key: 'arsiv', emoji: '📼', title: 'Archive', tagline: 'Songs you used to love, then forgot.', tint: MOOD_TINTS.arsiv },
]

export function moodByKey(key: string): MoodDef | undefined {
  return MOODS.find((m) => m.key === key)
}

export interface MoodTrack {
  trackId: string | null
  title: string
  artistName: string | null
  album: string | null
  imageUrl: string | null
  moodPlayCount: number
  /** Spotify DELETE için gerekli (migration 0271 payload'a ekledi). */
  spotifyId: string | null
}

/**
 * Mood listesi — PAKETTEN (`mood_pkg`, migration 0169+0171).
 *
 * ÖNCESİ: `mood_playlist` RPC'si ~280–350 ms (kimlikli ölçüm, 2026-08-01;
 * ilk koşum 3061 ms görünüyordu ama o soğuk başlangıçtı).
 * SONRASI: tek `select` → **0,071 ms** · buffer 2 · `Index Scan`.
 *
 * `null` dönerse paket henüz üretilmemiş → çağıran *"hazırlanıyor"* göstermeli,
 * **canlı hesaba düşmemeli** (§12.4-A bağlayıcı kuralı).
 *
 * ⚠ Yalnız SAYFA bunu kullanır. `/api/mood/create-playlist` bilinçli olarak
 * `getMoodPlaylist` (RPC) yolunda kalır — bkz. o fonksiyonun notu.
 */
export async function getMoodPackage(
  userId: string,
  moodKey: MoodKey,
): Promise<MoodTrack[] | null> {
  try {
    const supabase = await createClient()
    // NOT: tablo migration 0169 ile eklendi; üretilmiş tip dosyası henüz
    // tanımıyor — diğer paket okumalarıyla aynı desen.
    const { data, error } = await (
      supabase.from as unknown as (t: string) => {
        select: (c: string) => {
          eq: (c: string, v: unknown) => {
            eq: (c: string, v: unknown) => {
              maybeSingle: () => Promise<{
                data: {
                  payload: Array<{
                    track_id: string | null
                    title: string | null
                    artist_name: string | null
                    album: string | null
                    image_url: string | null
                    play_count: number | string
                    spotify_id?: string | null
                  }>
                } | null
                error: unknown
              }>
            }
          }
        }
      }
    )('mood_pkg')
      .select('payload')
      .eq('user_id', userId)
      .eq('mood_key', moodKey)
      .maybeSingle()

    if (error) throw error
    if (!data) return null // paket YOK → "hazırlanıyor"

    // Eşleme RPC yoluyla BİREBİR aynı — ayrışırsa aynı kullanıcı sayfada ve
    // Spotify'a yazılan listede farklı veri görür.
    return (data.payload ?? []).map((r) => ({
      trackId: r.track_id ?? null,
      title: r.title ?? '',
      artistName: r.artist_name ?? null,
      album: r.album ?? null,
      imageUrl: r.image_url ?? null,
      moodPlayCount: Number(r.play_count),
      spotifyId: r.spotify_id ?? null,
    }))
  } catch (err) {
    console.error('[mood] getMoodPackage başarısız — paket yok sayıldı:', err)
    return null
  }
}

/**
 * ⚠ 2026-08-01 (paket #6): `/playlists/mood/[key]` SAYFASI artık bunu ÇAĞIRMIYOR —
 * `getMoodPackage` kullanıyor.
 *
 * Bu fonksiyon **paket üreticisinin dayandığı RPC'yi** sarmalıyor ve
 * `/api/mood/create-playlist` için DURUYOR. O uç kullanıcının Spotify
 * hesabına gerçek playlist yazıyor; pakete bağlansaydı kullanıcı "gece yarısı
 * üretilmiş" listeyi Spotify'a yazardı — dış dünyaya taşan, geri alınamaz bir
 * bayatlık. Sayfada bayat liste kabul edilebilir, Spotify'a bayat yazmak değil.
 *
 * Silmeden önce `grep` ile tüm çağıranlar aranmalı (§12.3).
 */
export async function getMoodPlaylist(
  userId: string,
  moodKey: MoodKey,
  limit: number = MOOD_TRACK_LIMIT,
): Promise<MoodTrack[]> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('mood_playlist', {
      p_user_id: userId,
      p_mood_key: moodKey,
      p_limit: limit,
    })
    if (error || !data) return []
    return (data as Array<{
      track_id: string | null
      title: string | null
      artist_name: string | null
      album: string | null
      image_url: string | null
      play_count: number
      spotify_id?: string | null
    }>).map((r) => ({
      trackId: r.track_id ?? null,
      title: r.title ?? '',
      artistName: r.artist_name ?? null,
      album: r.album ?? null,
      imageUrl: r.image_url ?? null,
      moodPlayCount: Number(r.play_count),
      spotifyId: r.spotify_id ?? null,
    }))
  } catch (err) {
    console.error('[mood] getMoodPlaylist başarısız:', err)
    return []
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// ÇALIŞMA ALANI (migration 0255) — kullanıcının mood listesi üzerindeki niyeti
//
// ⚠ `mood_pkg` CRON'un ürettiği paket; her tazelemede `payload` yeniden
//   yazılır. Kullanıcı düzenlemesi oraya yazılsaydı bir sonraki turda
//   sessizce silinirdi. Bu yüzden ayrı tablo: `mood_workspace`.
// ═══════════════════════════════════════════════════════════════════════════

export interface MoodWorkspace {
  /** Kullanıcının listeden çıkardığı şarkılar. */
  hiddenTrackIds: string[]
  /** Spotify'a en son aktarım zamanı — `null` ise hiç aktarılmadı. */
  exportedAt: string | null
  /** Aktarılan Spotify playlist kimliği ("Spotify'da aç" için). */
  exportedPlaylistId: string | null
  /**
   * Haftalık senkron açık mı (migration 0270). `true` ise `mood_pkg_runner`
   * bu playlist'i haftada bir yeni pakete göre Spotify'da GÜNCELLER
   * (`replaceTracksOnSpotify`). Yalnız `exportedPlaylistId` doluysa anlamlı —
   * hiç aktarılmamış bir mood'da senkron edecek playlist yok.
   */
  weeklySyncEnabled: boolean
}

const BOS_CALISMA_ALANI: MoodWorkspace = {
  hiddenTrackIds: [],
  exportedAt: null,
  exportedPlaylistId: null,
  weeklySyncEnabled: false,
}

/**
 * Mood çalışma alanını okur. Kayıt yoksa boş varsayılan döner — çağıran
 * taraf ayrıca "var mı" kontrolü yapmasın diye RPC `LEFT JOIN` kullanıyor.
 *
 * ⚠ Hata yutuluyor ve boş dönüyor: çalışma alanı **ikincil** veridir.
 *   Okunamazsa mood listesi yine de gösterilmeli — kullanıcı şarkılarını
 *   göremez hâle gelmemeli. (Kaybolan tek şey: gizleme ve export damgası.)
 */
export async function getMoodWorkspace(moodKey: MoodKey): Promise<MoodWorkspace> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_mood_workspace', {
      p_mood_key: moodKey,
    })
    if (error) throw error
    const row = Array.isArray(data) ? data[0] : null
    if (!row) return BOS_CALISMA_ALANI
    return {
      hiddenTrackIds: row.hidden_track_ids ?? [],
      exportedAt: row.exported_at ?? null,
      exportedPlaylistId: row.exported_playlist_id ?? null,
      weeklySyncEnabled: row.weekly_sync_enabled ?? false,
    }
  } catch (err) {
    console.error('[mood] getMoodWorkspace başarısız:', err)
    return BOS_CALISMA_ALANI
  }
}

/**
 * Haftalık senkron tercihini açar/kapatır (migration 0270, `set_mood_weekly_sync`).
 * Yalnız Spotify'a en az bir kez aktarılmış (`exportedPlaylistId` dolu) bir
 * mood'ta anlamlıdır — çağıran taraf bunu UI'da zaten kısıtlar.
 */
export async function setMoodWeeklySync(moodKey: MoodKey, enabled: boolean): Promise<boolean> {
  try {
    const supabase = await createClient()
    const { error } = await supabase.rpc('set_mood_weekly_sync', {
      p_mood_key: moodKey,
      p_enabled: enabled,
    })
    if (error) throw error
    return true
  } catch (err) {
    console.error('[mood] setMoodWeeklySync başarısız:', err)
    return false
  }
}
