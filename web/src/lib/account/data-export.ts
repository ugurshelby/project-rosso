import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * KVKK/GDPR "Verilerimi talep et" — veri taşınabilirliği paketi (2026-07-27).
 *
 * Efendim'in tarifi: SMTP henüz kurulmadı (Resend'e geçiş bekliyor). O yüzden
 * ÖNCE "veri olarak ne vereceğimizi belirleyen sistem" kurulur; kullanıcı paketi
 * ANINDA indirir. SMTP gelince bu fonksiyon aynen kullanılır, çıktısı maile ZIP
 * olarak eklenir (yalnız teslim kanalı değişir, İÇERİK aynı kalır — §1.7).
 *
 * ── Kapsam kararı (KVKK m.11 "veri taşınabilirliği"): kullanıcının SAĞLADIĞI
 *    ve onu TANIMLAYAN veriler. Sistem içi/hassas/başka kullanıcıyı ifşa eden
 *    veriler HARİÇ. Her tablo için gerekçe aşağıda.
 *
 *  DAHİL:
 *   - Hesap/tercih: user_preferences, user_consents, user_plans
 *   - Aktivite (kullanıcının kendi dinleme/etkileşim geçmişi): play_events,
 *     podcast_events, liked_songs_events, playlist_track_events, car_sessions,
 *     user_export_signals
 *   - Playlist'ler: playlists (+ playlist_tracks)
 *   - Türetilmiş kimlik (kullanıcıyı doğrudan ilgilendirir): recaps,
 *     user_taste_profile, user_genre_vectors, journey_arc,
 *     journey_year_milestones, journey_ritual_answers
 *   - Mood kararları (kullanıcının kendi verdiği sinyal): mood_workspace,
 *     mood_track_feedback
 *   - Bağlantı META'sı: platform_connections — ⚠ access/refresh TOKEN HARİÇ
 *     (şifreli sır; kullanıcıya ham token vermek güvenlik açığı). Yalnız hangi
 *     platform, ne zaman bağlandı, aktif mi.
 *
 *  HARİÇ (ve NEDEN):
 *   - Token'lar → şifreli sır, ifşa güvenlik açığı.
 *   - spotify_byoc_credentials → client_secret access/refresh token'larla AYNI
 *     kategoride bir sır; asla düz metin dönmez.
 *   - kullanici_animasyonlari → arayüz durumu; hesap silinince CASCADE ile gider.
 *   - system_logs → operasyonel iz, kişisel içerik değil.
 *   - migration_jobs/queue, export_jobs, sync_rules, auto_playlist_rules,
 *     user_migration_quota → sistem/iş kuyruğu meta'sı.
 *   - *_cache, user_top_strips, user_track_weights → türetilmiş/geçici;
 *     kaynak veriden her an yeniden üretilir.
 */

/** İçindeki her tablo user_id'ye göre süzülüp aynen dökülür (küçük tablolar). */
const DIRECT_TABLES = [
  'user_preferences',
  'user_consents',
  'user_plans',
  'recaps',
  'user_taste_profile',
  'user_genre_vectors',
  'journey_arc',
  'journey_year_milestones',
  'journey_ritual_answers',
  'liked_songs_events',
  'playlist_track_events',
  'car_sessions',
  'user_export_signals',
  'podcast_events',
  'mood_workspace',
  'mood_track_feedback',
] as const

export interface DataExportBundle {
  meta: {
    exported_at: string
    user_id: string
    email: string | null
    format_version: 1
    note: string
  }
  account: Record<string, unknown>
  tables: Record<string, unknown[]>
  play_events: { count: number; rows: unknown[] }
  playlists: unknown[]
  platform_connections: Array<{ platform: string; connected_at: string | null; is_active: boolean }>
}

/**
 * Kullanıcının kişisel veri paketini toplar. `service` RLS'i bypass eden
 * service-role client olmalı (kullanıcı adına tüm satırları okumak için —
 * çağıran route önce oturumu doğrular, yalnız kendi user_id'sini geçirir).
 */
export async function collectUserDataExport(
  service: SupabaseClient,
  userId: string,
  email: string | null,
): Promise<DataExportBundle> {
  const tables: Record<string, unknown[]> = {}

  // Küçük tabloları paralel çek.
  await Promise.all(
    DIRECT_TABLES.map(async (table) => {
      const { data, error } = await service.from(table).select('*').eq('user_id', userId)
      tables[table] = error ? [] : (data ?? [])
    }),
  )

  const account: Record<string, unknown> = { user_id: userId, email }

  // play_events büyük olabilir (organik kullanıcıda 100K+). Tümünü döneriz ama
  // sayısını ayrı veririz. RLS bypass + tek user_id filtresi → REST ~1000 satır
  // kırpması RİSKİ VAR (§1.65). Bu yüzden sayfalayarak çekeriz.
  const playEvents = await fetchAllRows(service, 'play_events', userId)

  // Playlist'ler + track'leri (iç içe).
  const { data: playlistsRaw } = await service
    .from('playlists')
    .select('*, playlist_tracks(*)')
    .eq('user_id', userId)

  // platform_connections — token'ları ASLA dahil etme.
  const { data: connsRaw } = await service
    .from('platform_connections')
    .select('platform, connected_at, is_active')
    .eq('user_id', userId)

  return {
    meta: {
      exported_at: new Date().toISOString(),
      user_id: userId,
      email,
      format_version: 1,
      note:
        'Bu paket Rosso hesabındaki kişisel verilerinin bir kopyasıdır (KVKK m.11 / GDPR Art. 20). ' +
        'Güvenlik gereği erişim jetonların (Spotify oturum anahtarların) dahil edilmemiştir.',
    },
    account,
    tables,
    play_events: { count: playEvents.length, rows: playEvents },
    playlists: playlistsRaw ?? [],
    platform_connections: (connsRaw ?? []) as DataExportBundle['platform_connections'],
  }
}

/**
 * Bir tabloyu user_id'ye göre SAYFALAYARAK çeker — REST'in ~1000 satır sessiz
 * kırpmasını (§1.65) aşmak için. play_events gibi büyüyen tablolarda şart.
 */
async function fetchAllRows(
  service: SupabaseClient,
  table: string,
  userId: string,
  pageSize = 1000,
): Promise<unknown[]> {
  const all: unknown[] = []
  let from = 0
  // Güvenlik tavanı: makul bir üst sınır (kötü niyetli/bozuk durumda sonsuz döngü yok).
  const MAX_ROWS = 1_000_000
  for (;;) {
    const { data, error } = await service
      .from(table)
      .select('*')
      .eq('user_id', userId)
      .order('id', { ascending: true })
      .range(from, from + pageSize - 1)
    if (error || !data || data.length === 0) break
    all.push(...data)
    if (data.length < pageSize || all.length >= MAX_ROWS) break
    from += pageSize
  }
  return all
}
