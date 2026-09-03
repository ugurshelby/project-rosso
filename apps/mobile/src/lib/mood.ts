/**
 * Anlar (mood listeleri) — FAZ 12.3.
 *
 * 🔴 ÖNCEKİ HÂL (ölçüldü 2026-08-09): `MoodScreen` 20 satır, `MoodDetailScreen`
 *    24 satırdı ve ikisi de `PreparingState` gösteriyordu — *"Dinleme verin
 *    işlendikçe belirecek, birkaç saat sürebilir."* Kullanıcının **113 listesi**
 *    vardı ve mood paketleri canlıda **hazırdı** (ölçüm: her mood 50 şarkı).
 *    Mesaj yalan söylüyordu. §19.7'nin doğduğu bulgu.
 *
 * Web karşılığı: `src/lib/analytics/mood.ts` — 5 sabit mood, içerik kişisel.
 *
 * ⚠ §12.4-A: paket yoksa **boş döner, canlı hesaba DÜŞMEZ**. `mood_playlist`
 *   RPC'si ~280–350 ms; yedek yol diye tutmak, düzeltilen yavaşlığı en kötü
 *   anda geri getirirdi. Paket yoksa ekran gerçekten "hazırlanıyor" der —
 *   o durumda mesaj DOĞRUdur.
 */

import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'
import { MOOD_TINTS } from './mood-tints'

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

export interface MoodDef {
  key: MoodKey
  emoji: string
  title: string
  /** Kişisel dokunuş — "dinleyen insanı anlatır". */
  tagline: string
  /** Mood atmosfer rengi — kapağın baskın tonuyla uyumlu. */
  tint: string
}

/**
 * Mood iskelesi — web `MOODS` ile **birebir aynı** (metin, sıra, renk).
 *
 * ⚠ Metinler kopyalandı, türetilmedi: web `server-only` işaretli bir modül,
 *   mobil onu import edemez. İkisi ayrışırsa aynı mood iki platformda farklı
 *   anlatılır — bu yüzden değişiklik iki dosyada birlikte yapılır.
 *
 * 2026-08-11 (migration 0269): `su_siralar` + `dagittik_galiba` eklendi.
 * 2026-08-11 gece oturumu (migration 0271): `takinti`, `kesif`, `arsiv`
 * eklendi — katalog 10'a tamamlandı, `gece3`/`gecesurus` saat çakışması
 * düzeltildi (§ web mood.ts aynı notu taşıyor).
 */
export const MOODS: MoodDef[] = [
  {
    key: 'gece3',
    emoji: '🌙',
    title: '3am',
    tagline: 'The sound of the hours when sleep will not come and the world has gone quiet.',
    tint: MOOD_TINTS.gece3,
  },
  {
    key: 'gecesurus',
    emoji: '🏎️',
    title: 'Night Drive',
    tagline: 'Windows down, the city behind you — music for clearing your head.',
    tint: MOOD_TINTS.gecesurus,
  },
  {
    key: 'su_siralar',
    emoji: '📍',
    title: 'Lately',
    tagline: 'The songs you have been circling back to these past weeks.',
    tint: MOOD_TINTS.su_siralar,
  },
  {
    key: 'gunduz',
    emoji: '🥊',
    title: 'Day Fuel',
    tagline: 'Hard pieces that lift your energy in the middle of the day.',
    tint: MOOD_TINTS.gunduz,
  },
  {
    key: 'sabah',
    emoji: '🌅',
    title: 'Morning',
    tagline: 'Beside the first coffee, a soft way into the day.',
    tint: MOOD_TINTS.sabah,
  },
  {
    key: 'odak',
    emoji: '🎯',
    title: 'Focus',
    tagline: 'No lyrics, nothing to pull you away; just you and the work.',
    tint: MOOD_TINTS.odak,
  },
  {
    key: 'takinti',
    emoji: '🔁',
    title: 'On Repeat',
    tagline: 'Those songs you hit again without getting tired of them.',
    tint: MOOD_TINTS.takinti,
  },
  {
    key: 'dagittik_galiba',
    emoji: '🌧️',
    title: 'Falling Apart',
    tagline: 'The songs your hands go to when something in you tightens.',
    tint: MOOD_TINTS.dagittik_galiba,
  },
  {
    key: 'kesif',
    emoji: '🧭',
    title: 'Discovery',
    tagline: 'New voices you have met lately.',
    tint: MOOD_TINTS.kesif,
  },
  {
    key: 'arsiv',
    emoji: '📼',
    title: 'Archive',
    tagline: 'Songs you used to love, then forgot.',
    tint: MOOD_TINTS.arsiv,
  },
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
  playCount: number
}

/**
 * Bir mood'un şarkıları — `mood_pkg` paketinden.
 *
 * ⚠ Sözleşme canlıdan ÖLÇÜLDÜ (2026-08-09), tahmin değil:
 *   `mood_pkg(user_id, mood_key, payload jsonb, tz, generated_at)` ve
 *   `payload` doğrudan bir DİZİ (nesne değil), elemanları:
 *   `{track_id, title, artist_name, album, image_url, play_count}`.
 *
 * `null` dönüşü "paket yok" demektir → çağıran `PreparingState` gösterir.
 * Boş dizi ise "paket var ama şarkı çıkmadı" → `EmptyState`. İkisi AYRI
 * durumdur (§8); aynı yüzeye indirgemek FAZ 12'nin düzelttiği hatanın ta
 * kendisidir.
 */
export function useMoodTracks(moodKey: string | null) {
  return useQuery({
    queryKey: ['mood-tracks', moodKey],
    enabled: Boolean(moodKey),
    queryFn: async (): Promise<MoodTrack[] | null> => {
      if (!moodKey) return null

      const { data: userRes } = await supabase.auth.getUser()
      const userId = userRes.user?.id
      if (!userId) return null

      const { data, error } = await supabase
        .from('mood_pkg')
        .select('payload')
        .eq('user_id', userId)
        .eq('mood_key', moodKey)
        .maybeSingle()

      if (error) throw error
      if (!data) return null // paket YOK → "hazırlanıyor"

      type Row = {
        track_id: string | null
        title: string | null
        artist_name: string | null
        album: string | null
        image_url: string | null
        play_count: number | string | null
      }

      const ham = (data as { payload: Row[] | null }).payload
      if (!Array.isArray(ham)) return null

      return ham.map((t) => ({
        trackId: t.track_id,
        title: t.title ?? 'Unknown',
        artistName: t.artist_name,
        album: t.album,
        imageUrl: t.image_url,
        playCount: Number(t.play_count ?? 0),
      }))
    },
    // Mood paketi cron'un günlük ürettiği bir paket — `daily` katmanı.
    ...cacheFor('daily'),
  })
}

/**
 * Beş mood'un hangilerinin hazır olduğu — liste ekranı için tek sorgu.
 *
 * ⚠ Web bu sayfada DB'ye **hiç** sorgu atmıyor (ölçülmüş karar: beş mood'u
 *   çekip yalnız `length` okumak 7,6 sn'ye mal oluyordu). Mobil de şarkıları
 *   ÇEKMİYOR — yalnız `mood_key` kolonunu okuyor, bu tek indeks taraması.
 *   Amaç sayı göstermek değil, **hazır olmayan mood'u dürüstçe işaretlemek**.
 */
export function useMoodReadiness() {
  return useQuery({
    queryKey: ['mood-readiness'],
    queryFn: async (): Promise<MoodKey[]> => {
      const { data: userRes } = await supabase.auth.getUser()
      const userId = userRes.user?.id
      if (!userId) return []

      const { data, error } = await supabase
        .from('mood_pkg')
        .select('mood_key')
        .eq('user_id', userId)

      if (error) throw error
      return ((data ?? []) as Array<{ mood_key: string }>)
        .map((r) => r.mood_key)
        .filter((k): k is MoodKey => MOODS.some((m) => m.key === k))
    },
    ...cacheFor('daily'),
  })
}
