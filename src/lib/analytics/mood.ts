import 'server-only'

import { createClient } from '@/lib/supabase/server'

/**
 * FAZ MOOD (Efendim 2026-07-26): his/an bazlı öneri playlist'leri.
 * mood_playlist RPC'sine (migration 0137) bağlanır. 5 sabit mood, içerik kişisel.
 */

export type MoodKey = 'gece3' | 'gecesurus' | 'gunduz' | 'sabah' | 'odak'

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

/** 5 sabit mood iskelesi (içerik kişiye özel gelir). Sıra = UI sırası. */
export const MOODS: MoodDef[] = [
  { key: 'gece3', emoji: '🌙', title: 'Gecenin Üçü', tagline: 'Uykunun kaçtığı, dünyanın sustuğu saatlerin sesi.', tint: '#5b7ea6' },
  { key: 'gecesurus', emoji: '🏎️', title: 'Gece Sürüşü', tagline: 'Camlar açık, şehir arkanda — kafa dağıtma müziği.', tint: '#ff5a8a' },
  { key: 'gunduz', emoji: '🥊', title: 'Gündüz Yakıtı', tagline: 'Günün ortasında enerjini yükselten sert parçalar.', tint: '#ff7a2e' },
  { key: 'sabah', emoji: '🌅', title: 'Sabah', tagline: 'İlk kahvenin yanında, güne yumuşak bir giriş.', tint: '#ffb877' },
  { key: 'odak', emoji: '🎯', title: 'Odak', tagline: 'Sözsüz, dikkatini dağıtmayan; sadece sen ve iş.', tint: '#7fd3c4' },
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
}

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
    }>).map((r) => ({
      trackId: r.track_id ?? null,
      title: r.title ?? '',
      artistName: r.artist_name ?? null,
      album: r.album ?? null,
      imageUrl: r.image_url ?? null,
      moodPlayCount: Number(r.play_count),
    }))
  } catch (err) {
    console.error('[mood] getMoodPlaylist başarısız:', err)
    return []
  }
}
