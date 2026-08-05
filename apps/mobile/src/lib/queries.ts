import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'

/**
 * Mobil veri çekme hook'ları — web ile AYNI Supabase RPC'leri (karar-8).
 * TanStack Query cache'ler (design.md §10: cache baştan mimarinin parçası;
 * offline'da son veriyi gösterir, boş ekran değil).
 *
 * Tüm RPC'ler RLS/SECURITY DEFINER korumalı — mobil anon key ile çağırır,
 * kullanıcının kendi verisini auth.uid() üzerinden alır.
 */

// ── Recap listesi (arşiv) ──
export interface RecapRow {
  id: string
  period_type: string
  period_label: string
  period_start: string
  period_end: string
}

export function useRecaps(periodType: 'month' | 'year') {
  return useQuery({
    queryKey: ['recaps', periodType],
    queryFn: async (): Promise<RecapRow[]> => {
      // ⚠ `p_user_id` ZORUNLU (canlı imza: `list_recaps(p_user_id uuid,
      // p_period_type text)` — varsayılanı YOK). Eksikken PostgREST fonksiyonu
      // hiç bulamıyor (`42883 does not exist`) → 404 → ekran "yüklenemedi"
      // deyip kullanıcıya "bağlantını kontrol et" diyordu; yanlış sebep.
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []
      const { data, error } = await supabase.rpc('list_recaps', {
        p_user_id: user.user.id,
        p_period_type: periodType,
      })
      if (error) throw error
      return (data ?? []) as RecapRow[]
    },
    staleTime: 5 * 60 * 1000, // 5 dk — cache'ten hızlı açılış
  })
}

// ── Journey yılları (Zevkin/Ana Sayfa istatistik kaynağı) ──
/** Paketin `covers[]` öğesi (canlıdan ölçüldü, 2026-08-04). */
export interface JourneyCover {
  title: string
  artist: string | null
  image_url: string | null
  plays: number
  track_id: string | null
}

export interface JourneyYearRow {
  year: number
  play_count: number
  total_minutes: number
  artist_count: number
  new_artist_count: number
  discovery_rate: number
  genre_label: string | null
  genre_variety: number
  /**
   * O yılın en çok dinlenen şarkı kapakları. Paket bunu taşıyor (ölçüldü);
   * eski tip tanımı atlamıştı, bu yüzden mobilde kapak şeridi çizilemiyordu.
   * Eski paketlerde alan olmayabilir → opsiyonel.
   */
  covers?: JourneyCover[]
}

/**
 * Journey yıl kartları — **paketten** okur (`journey_year_pkg`).
 *
 * ⚠ Eskiden `get_journey_years` RPC'si çağrılıyordu: ölçüm (2026-08-02)
 * **ort. 3.604 ms · en kötü 7.577 ms**. Web tarafı 2026-07-31'de paketlemeye
 * geçmişti (Aşama 3, paket #1) ama **mobil atlanmıştı** — aynı ağır sorgu
 * telefondan çağrılmaya devam ediyordu.
 *
 * Paket cron'la üretilir; okuma tek `select` (web'de 0,13 ms ölçüldü).
 *
 * ⚠ Paket yoksa BOŞ döner, canlı hesaba DÜŞMEZ (§12.4-A). Kullanıcı Faz 3'e
 * yeni geçtiyse ekran "hazırlanıyor" demeli — 3,6 saniyelik sorguyu yedek yol
 * diye tutmak, düzeltilen yavaşlığı en kötü anda geri getirir.
 */
export function useJourneyYears() {
  return useQuery({
    queryKey: ['journey-years'],
    queryFn: async (): Promise<JourneyYearRow[]> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []

      const { data, error } = await supabase
        .from('journey_year_pkg')
        .select('year, payload')
        .eq('user_id', user.user.id)
        .order('year', { ascending: true })

      if (error) throw error

      // Paket payload'ı RPC satırıyla aynı alanları taşır (0159 sözleşmesi).
      return (data ?? []).map((row) => (row as { payload: JourneyYearRow }).payload)
    },
    staleTime: 10 * 60 * 1000,
  })
}

// ── Recap detay (M3 story-deck) ──
export interface RecapArtist {
  name: string
  plays: number
  image_url: string | null
}
export interface RecapTrack {
  title: string
  artist: string | null
  plays: number
  image_url: string | null
}
/** Kart 6 — Ses manzarası: 24 saatlik dinleme dağılımı + zirve saat. */
export interface RecapSoundscape {
  hourly: number[]
  peak_hour: number
}

/** Kart 7 — Keşif: o dönem ilk kez dinlenenler. */
export interface RecapDiscovery {
  new_tracks: number
  new_artists: number
  top_track: { title: string; artist: string; image_url: string | null } | null
  top_artist: { name: string; image_url: string | null } | null
}

/** Kart 8 — Zirve gün: en çok dinlenen tek gün. */
export interface RecapPeakDay {
  day: string
  plays: number
  minutes: number
  tracks: { title: string; artist: string; plays: number; image_url: string | null }[]
}

export interface RecapDetailData {
  periodLabel: string
  year: number | null
  cover: { issue_label: string; period_label: string } | null
  manifesto: { minutes: number; tracks: number; artists: number; dominant_genre: string | null } | null
  topArtists: RecapArtist[]
  topTracks: RecapTrack[]
  streak: { days: number; start: string; end: string } | null
  // ⚠ Aşağıdaki üçü payload'da ZATEN VARDI ama okunmuyordu (ölçüldü
  // 2026-08-06: `recaps.payload` 12 alan taşıyor, mobil yalnız 5'ini
  // alıyordu). Web 10 kart gösterirken mobil 5 kart gösteriyordu —
  // veri eksikliği değil, okuyucu eksikliği.
  soundscape: RecapSoundscape | null
  discovery: RecapDiscovery | null
  peakDay: RecapPeakDay | null
}

export function useRecapDetail(periodLabel: string | null) {
  return useQuery({
    queryKey: ['recap-detail', periodLabel],
    enabled: !!periodLabel,
    queryFn: async (): Promise<RecapDetailData | null> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user || !periodLabel) return null
      const { data, error } = await supabase.rpc('get_recap_by_label', {
        p_user_id: user.user.id,
        p_period_label: periodLabel,
      })
      if (error) throw error
      const row = (data?.[0] ?? null) as
        | { period_type: string; period_label: string; payload: Record<string, unknown> }
        | null
      if (!row) return null
      const p = row.payload ?? {}
      const yearMatch = /^\d{4}$/.exec(row.period_label)
      return {
        periodLabel: row.period_label,
        year: yearMatch ? Number(row.period_label) : null,
        cover: (p.cover ?? null) as RecapDetailData['cover'],
        manifesto: (p.manifesto ?? null) as RecapDetailData['manifesto'],
        topArtists: (p.top_artists ?? []) as RecapArtist[],
        topTracks: (p.top_tracks ?? []) as RecapTrack[],
        streak: (p.streak ?? null) as RecapDetailData['streak'],
        soundscape: (p.soundscape ?? null) as RecapSoundscape | null,
        discovery: (p.discovery ?? null) as RecapDiscovery | null,
        peakDay: (p.peak_day ?? null) as RecapPeakDay | null,
      }
    },
    staleTime: 10 * 60 * 1000,
  })
}

// ── Keşif önerileri (M6) ──
export interface Suggestion {
  candidateId: string
  username: string | null
  displayName: string | null
  age: number | null
  bio: string | null
  affinityPct: number
  sharedRare: string[]
  source: 'social' | 'contrast'
}

export function useSuggestions() {
  return useQuery({
    queryKey: ['suggestions'],
    queryFn: async (): Promise<Suggestion[]> => {
      // `p_user_id`'nin varsayılanı `auth.uid()`; yine de AÇIKÇA geçiyoruz.
      // Sebep: fonksiyon `p_user_id IS DISTINCT FROM auth.uid()` ile kendini
      // koruyor — oturum düşmüşse varsayılan NULL olur ve sessizce boş liste
      // döner. Açık geçince niyet net, davranış aynı.
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []
      const { data, error } = await supabase.rpc('get_suggestions', {
        p_user_id: user.user.id,
        p_limit: 12,
      })
      if (error) throw error
      type Row = {
        candidate_id: string
        username: string | null
        display_name: string | null
        age: number | null
        bio: string | null
        affinity_pct: number
        shared_rare: unknown
        source: string
      }
      return ((data ?? []) as Row[]).map((r) => ({
        candidateId: r.candidate_id,
        username: r.username,
        displayName: r.display_name,
        age: r.age,
        bio: r.bio,
        affinityPct: Math.round(Number(r.affinity_pct)),
        sharedRare: Array.isArray(r.shared_rare)
          ? (r.shared_rare as unknown[]).filter((v): v is string => typeof v === 'string')
          : [],
        source: r.source === 'contrast' ? 'contrast' : 'social',
      }))
    },
    staleTime: 5 * 60 * 1000,
  })
}

// ── Sohbet listesi (M6 Mesajlar — okuma) ──
export interface ConversationRow {
  id: string
  otherUserId: string
  otherName: string | null
  lastMessageBody: string | null
  lastMessageAt: string | null
  unreadCount: number
}

export function useConversations() {
  return useQuery({
    queryKey: ['conversations'],
    queryFn: async (): Promise<ConversationRow[]> => {
      const { data: userRes } = await supabase.auth.getUser()
      const me = userRes.user
      if (!me) return []

      // RLS yalnız katılımcı olduğum sohbetleri döner.
      const { data: convos, error } = await supabase
        .from('conversations')
        .select('id, user_a, user_b, updated_at')
        .order('updated_at', { ascending: false })
      if (error) throw error
      if (!convos || convos.length === 0) return []

      const otherIds = convos.map((c) => (c.user_a === me.id ? c.user_b : c.user_a))
      // Karşı taraf public profilleri (tek sorgu).
      const { data: profs } = await supabase
        .from('social_profiles_public')
        .select('user_id, username, display_name')
        .in('user_id', otherIds)
      const nameOf = new Map<string, string | null>()
      for (const p of profs ?? []) {
        nameOf.set(p.user_id as string, (p.display_name as string) ?? (p.username as string) ?? null)
      }

      // Her sohbet için son mesaj + okunmamış (paralel).
      return Promise.all(
        convos.map(async (c): Promise<ConversationRow> => {
          const otherUserId = c.user_a === me.id ? c.user_b : c.user_a
          const [lastRes, unreadRes] = await Promise.all([
            supabase
              .from('messages')
              .select('body, created_at')
              .eq('conversation_id', c.id)
              .order('created_at', { ascending: false })
              .limit(1)
              .maybeSingle(),
            supabase
              .from('messages')
              .select('id', { count: 'exact', head: true })
              .eq('conversation_id', c.id)
              .is('read_at', null)
              .neq('sender_id', me.id),
          ])
          return {
            id: c.id,
            otherUserId,
            otherName: nameOf.get(otherUserId) ?? null,
            lastMessageBody: (lastRes.data?.body as string) ?? null,
            lastMessageAt: (lastRes.data?.created_at as string) ?? null,
            unreadCount: unreadRes.count ?? 0,
          }
        }),
      )
    },
    staleTime: 60 * 1000, // mesajlar daha taze
  })
}

// ── Sohbet detayı + mesaj gönderme (M6, mobil-design.md §Instagram sohbet) ──
export interface ChatMessage {
  id: string
  senderId: string
  body: string
  createdAt: string
  readAt: string | null
}

/**
 * Bir sohbetin mesajları (eskiden yeniye). Web `getConversation`'ın mobil hali:
 * RLS zaten katılımcı olmayanı keser, yalnız kendi sohbetimin mesajları döner.
 * `meId` de döner — baloncuğu hangi tarafa hizalayacağımızı bilmek için.
 */
export function useMessages(conversationId: string | null) {
  return useQuery({
    queryKey: ['messages', conversationId],
    enabled: !!conversationId,
    queryFn: async (): Promise<{ meId: string; messages: ChatMessage[] }> => {
      const { data: userRes } = await supabase.auth.getUser()
      const me = userRes.user
      if (!me || !conversationId) return { meId: '', messages: [] }

      const { data, error } = await supabase
        .from('messages')
        .select('id, sender_id, body, created_at, read_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
      if (error) throw error

      const messages: ChatMessage[] = (data ?? []).map((m) => ({
        id: m.id as string,
        senderId: m.sender_id as string,
        body: m.body as string,
        createdAt: m.created_at as string,
        readAt: (m.read_at as string) ?? null,
      }))
      return { meId: me.id, messages }
    },
    staleTime: 30 * 1000, // sohbet taze olmalı
  })
}

/**
 * Mesaj gönderme mutation'ı — web ile AYNI `send_message` RPC
 * (p_conversation, p_body → yeni mesaj id). Başarıda sohbet + liste cache'i
 * geçersiz kılınır (yeni mesaj hemen görünür, gerçek-zaman aboneliği yok).
 *
 * Boş/çok uzun mesaj web ile aynı kuralla (2000) client tarafında kesilir —
 * RPC de guard'lı ama kullanıcıya hızlı geri bildirim için burada da.
 */
export function useSendMessage(conversationId: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (body: string): Promise<string> => {
      const trimmed = body.trim()
      if (!conversationId) throw new Error('Sohbet bulunamadı.')
      if (trimmed.length === 0) throw new Error('Boş mesaj gönderilemez.')
      if (trimmed.length > 2000) throw new Error('Mesaj en fazla 2000 karakter olabilir.')

      const { data, error } = await supabase.rpc('send_message', {
        p_conversation: conversationId,
        p_body: trimmed,
      })
      if (error || !data) throw new Error('Mesaj gönderilemedi, tekrar dene.')
      return data as string
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages', conversationId] })
      qc.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}

/**
 * Karşı tarafın mesajını okundu işaretle (yalnız alıcı çağırabilir — RPC guard).
 * Fire-and-forget: hata sessiz (okundu işareti kritik değil, sohbet açılışında
 * çağrılır). Doğrudan UPDATE değil, sadece bu RPC (web ile aynı güvenlik).
 */
export async function markMessageRead(messageId: string): Promise<void> {
  try {
    await supabase.rpc('mark_message_read', { p_message: messageId })
  } catch {
    // sessiz — okundu işareti başarısızlığı sohbeti bozmaz
  }
}

// ── Dinleme Geçmişi (Ana Sayfa'dan açılan ekran) ──
export type HistoryTab = 'tracks' | 'artists' | 'albums'
export type HistoryPeriod = 'month' | 'year' | 'alltime'
export type HistorySort = 'time' | 'count'

export interface HistoryItem {
  key: string
  title: string
  subtitle: string | null
  imageUrl: string | null
  totalMs: number
  playCount: number
  /** Detay için (şarkıda track_id, sanatçıda isim) — mobil V1'de yalnız gösterim. */
  trackId: string | null
}

function periodRange(period: HistoryPeriod): { from: string | undefined; to: string } {
  const to = new Date()
  if (period === 'alltime') return { from: undefined, to: to.toISOString() }
  const from = new Date(to)
  if (period === 'month') from.setUTCMonth(from.getUTCMonth() - 1)
  else from.setUTCFullYear(from.getUTCFullYear() - 1)
  return { from: from.toISOString(), to: to.toISOString() }
}

export function useHistoryTop(tab: HistoryTab, period: HistoryPeriod, sort: HistorySort) {
  return useQuery({
    queryKey: ['history-top', tab, period, sort],
    queryFn: async (): Promise<HistoryItem[]> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []
      const range = periodRange(period)
      const rpc =
        tab === 'tracks' ? 'history_top_tracks'
        : tab === 'artists' ? 'history_top_artists'
        : 'history_top_albums'
      const { data, error } = await supabase.rpc(rpc, {
        p_user_id: user.user.id,
        p_from: range.from,
        p_to: range.to,
        p_limit: 100,
        p_sort: sort,
      })
      if (error) throw error
      type Row = {
        track_id?: string | null
        title?: string | null
        album?: string | null
        artist_name?: string | null
        image_url?: string | null
        play_count: number
        total_ms: number
      }
      return ((data ?? []) as Row[]).map((r, i): HistoryItem => {
        if (tab === 'tracks') {
          return {
            key: r.track_id ?? `t-${i}`,
            title: r.title ?? '',
            subtitle: r.artist_name ?? null,
            imageUrl: r.image_url ?? null,
            totalMs: Number(r.total_ms),
            playCount: Number(r.play_count),
            trackId: r.track_id ?? null,
          }
        }
        if (tab === 'artists') {
          return {
            key: `a-${r.artist_name ?? i}`,
            title: r.artist_name ?? '',
            subtitle: null,
            imageUrl: r.image_url ?? null,
            totalMs: Number(r.total_ms),
            playCount: Number(r.play_count),
            trackId: null,
          }
        }
        return {
          key: `al-${r.album ?? i}`,
          title: r.album ?? '',
          subtitle: r.artist_name ?? null,
          imageUrl: r.image_url ?? null,
          totalMs: Number(r.total_ms),
          playCount: Number(r.play_count),
          trackId: null,
        }
      })
    },
    staleTime: 5 * 60 * 1000,
  })
}

// ── Sosyal profil (Profil sekmesi) ──
export interface MyProfile {
  user_id: string
  username: string | null
  display_name: string | null
  bio: string | null
}

export function useMyProfile() {
  return useQuery({
    queryKey: ['my-profile'],
    queryFn: async (): Promise<MyProfile | null> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return null
      const { data, error } = await supabase
        .from('social_profiles')
        .select('user_id, username, display_name, bio')
        .eq('user_id', user.user.id)
        .maybeSingle()
      if (error) throw error
      return (data as MyProfile | null) ?? { user_id: user.user.id, username: null, display_name: null, bio: null }
    },
    staleTime: 10 * 60 * 1000,
  })
}
