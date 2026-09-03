import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { PhaseState, UserPhaseRow } from './phase'
import { parsePhaseState } from './phase'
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
  generated_at?: string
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
    staleTime: cacheFor('frozen').staleTime,
    gcTime: cacheFor('frozen').gcTime,
  })
}

export function usePhaseState() {
  return useQuery({
    queryKey: ['phase-state'],
    queryFn: async (): Promise<PhaseState | null> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return null
      const { data, error } = await supabase.rpc('user_phase', { p_user: user.user.id })
      if (error) throw error
      const row = (data as UserPhaseRow[] | null)?.[0]
      if (!row) return null
      return parsePhaseState(row)
    },
    staleTime: cacheFor('live').staleTime,
    gcTime: cacheFor('live').gcTime,
  })
}

// ── Journey (MJ-0 veri katmanı — web `src/lib/journey/read.ts`) ──
import type {
  JourneyArc,
  JourneyCover,
  JourneyPlayedRow,
  JourneyYearsPackage,
  RawJourneyPkgPayload,
} from './journey-types'
export type {
  GenreSlice,
  JourneyArc,
  JourneyCover,
  JourneyEra,
  JourneyYear,
  JourneyYearsPackage,
} from './journey-types'
import {
  journeyYearToRow,
  mapJourneyArc,
  mapJourneyRpcCovers,
  parseJourneyYearsPackage,
  type JourneyCoverRow,
  type JourneyYearRow,
} from './journey-parse'
export type { JourneyCoverRow, JourneyYearRow } from './journey-parse'

async function fetchJourneyYearPkgRows(userId: string) {
  const { data, error } = await supabase
    .from('journey_year_pkg')
    .select('year, payload, generated_at')
    .eq('user_id', userId)
    .order('year', { ascending: true })

  if (error) throw error
  return (data ?? []) as { year: number; payload: RawJourneyPkgPayload; generated_at: string }[]
}

/**
 * Journey yıl paketi — web `getJourneyYearsPackage`.
 * Paket yoksa `null` (canlı hesaba düşmez).
 */
export function useJourneyYearsPackage(coversPerYear = 12) {
  return useQuery({
    queryKey: ['journey-years-package', coversPerYear],
    queryFn: async (): Promise<JourneyYearsPackage | null> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return null
      const rows = await fetchJourneyYearPkgRows(user.user.id)
      return parseJourneyYearsPackage(rows, coversPerYear)
    },
    staleTime: cacheFor('frozen').staleTime,
    gcTime: cacheFor('frozen').gcTime,
  })
}

/**
 * Journey yıl kartları — `JourneyYearsScreen` geriye uyumluluk.
 * Aynı paket kaynağı; snake_case satır şekli.
 */
export function useJourneyYears() {
  return useQuery({
    queryKey: ['journey-years'],
    queryFn: async (): Promise<JourneyYearRow[]> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []

      const rows = await fetchJourneyYearPkgRows(user.user.id)
      const pkg = parseJourneyYearsPackage(rows, 12)
      if (!pkg) return []

      return pkg.years.map((y) => journeyYearToRow(y, pkg.covers[y.year] ?? []))
    },
    staleTime: cacheFor('frozen').staleTime,
    gcTime: cacheFor('frozen').gcTime,
  })
}

/** Bir yılın kapak mozaiği — paket yetersizse RPC yedeği (canlı hesap değil). */
export function useJourneyYearCovers(year: number | null, limit = 20) {
  return useQuery({
    queryKey: ['journey-year-covers', year, limit],
    enabled: year != null,
    queryFn: async (): Promise<JourneyCover[]> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user || year == null) return []

      const { data, error } = await supabase.rpc('get_journey_year_covers', {
        p_user_id: user.user.id,
        p_year: year,
        p_limit: limit,
      })
      if (error) throw error
      return mapJourneyRpcCovers(
        (data ?? []) as {
          track_id: string
          title: string
          artist: string | null
          spotify_id: string | null
          image_url: string | null
          plays: number
        }[],
      )
    },
    staleTime: cacheFor('frozen').staleTime,
    gcTime: cacheFor('frozen').gcTime,
  })
}

/**
 * Journey arc + canlı ilk/son parça — web `getJourneyArc`.
 * `build_journey_arc` yalnız payload yoksa çağrılır.
 */
export function useJourneyArc() {
  return useQuery({
    queryKey: ['journey-arc'],
    queryFn: async (): Promise<JourneyArc | null> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return null

      const userId = user.user.id

      const [existingResp, liveLastResp, liveFirstResp] = await Promise.all([
        supabase.from('journey_arc').select('payload').eq('user_id', userId).maybeSingle(),
        supabase.rpc('get_journey_last_played', { p_user_id: userId }),
        supabase.rpc('get_journey_first_played', { p_user_id: userId }),
      ])

      if (existingResp.error) throw existingResp.error
      if (liveLastResp.error) throw liveLastResp.error
      if (liveFirstResp.error) throw liveFirstResp.error

      let payload = existingResp.data?.payload as Record<string, unknown> | undefined

      if (!payload) {
        const { data: built, error } = await supabase.rpc('build_journey_arc', {
          p_user_id: userId,
        })
        if (error) throw error
        payload = (built as Record<string, unknown>) ?? undefined
      }

      if (!payload) return null

      const arc = mapJourneyArc(payload)
      if (!arc) return null

      const lastRow = (liveLastResp.data as JourneyPlayedRow[] | null)?.[0]
      if (lastRow) {
        arc.lastTrack = {
          title: lastRow.title,
          artist: lastRow.artist ?? 'Unknown artist',
          playedAt: lastRow.played_at,
          trackId: lastRow.track_id,
          imageUrl: lastRow.image_url ?? null,
        }
      }

      const firstRow = (liveFirstResp.data as JourneyPlayedRow[] | null)?.[0]
      if (firstRow) {
        arc.firstTrack = {
          title: firstRow.title,
          artist: firstRow.artist ?? 'Unknown artist',
          playedAt: firstRow.played_at,
          trackId: firstRow.track_id,
          imageUrl: firstRow.image_url ?? null,
        }
      }

      return arc
    },
    staleTime: cacheFor('frozen').staleTime,
    gcTime: cacheFor('frozen').gcTime,
  })
}

// ── Recap detay (M3 story-deck + MR-0 veri sözleşmesi) ──
import type { RecapDetailData } from './recap-types'
export type {
  RecapAlbum,
  RecapArtist,
  RecapDetailData,
  RecapDiscovery,
  RecapExtras,
  RecapManifestoEnriched,
  RecapObsession,
  RecapPeakDay,
  RecapPlacard,
  RecapStreak,
  RecapTrack,
} from './recap-types'
import { parseRecapDetail } from './recap-parse'
import { cacheFor } from './cache-policy'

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

      const { data: profile } = await supabase
        .from('social_profiles')
        .select('display_name')
        .eq('user_id', user.user.id)
        .maybeSingle()

      return parseRecapDetail(
        row,
        user.user.id,
        (profile?.display_name as string | null) ?? null,
      )
    },
    staleTime: cacheFor('frozen').staleTime,
    gcTime: cacheFor('frozen').gcTime,
  })
}

// ── Keşif önerileri (M6) ──
export interface Suggestion {
  candidateId: string
  username: string | null
  displayName: string | null
  age: number | null
  bio: string | null
  /**
   * 🔴 FAZ EŞLEŞME-V2: öneride uyum yüzdesi HER ZAMAN null. Burada müzik
   * örtüşmesi değil, sosyal yakınlık + dinleme alışkanlığı ölçülüyor;
   * yüzde basmak "zevkiniz %X uyuşuyor" yanılgısı üretirdi.
   */
  affinityPct: number | null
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
        affinity_pct: number | null
        shared_rare: unknown
        source: string
      }
      return ((data ?? []) as Row[]).map((r) => ({
        candidateId: r.candidate_id,
        username: r.username,
        displayName: r.display_name,
        age: r.age,
        bio: r.bio,
        // 🔴 NULL korunur — Math.round(Number(null)) NaN verir.
        affinityPct: r.affinity_pct == null ? null : Math.round(Number(r.affinity_pct)),
        sharedRare: Array.isArray(r.shared_rare)
          ? (r.shared_rare as unknown[]).filter((v): v is string => typeof v === 'string')
          : [],
        // ⚠ Kaynak artık 'social_2' | 'social_3' | 'behavior' (0260).
        source: r.source === 'social_2' || r.source === 'social_3' ? 'social' : 'contrast',
      }))
    },
    staleTime: cacheFor('social').staleTime,
    gcTime: cacheFor('social').gcTime,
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
              .select('body, created_at, deleted_at')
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
            // Geri alınmış mesaj listede BOŞ görünmesin (web ile aynı metin).
            lastMessageBody: lastRes.data
              ? (lastRes.data.deleted_at ? 'This message was deleted' : (lastRes.data.body as string))
              : null,
            lastMessageAt: (lastRes.data?.created_at as string) ?? null,
            unreadCount: unreadRes.count ?? 0,
          }
        }),
      )
    },
    staleTime: cacheFor('messages').staleTime,
    gcTime: cacheFor('messages').gcTime,
  })
}

// ── Sohbet detayı + mesaj gönderme (M6, mobil-design.md §Instagram sohbet) ──
export interface ChatMessage {
  id: string
  senderId: string
  body: string
  createdAt: string
  readAt: string | null
  /**
   * Gönderen mesajı geri aldıysa dolu (migration 0277). Satır silinmez —
   * `body` sunucuda boşaltılır, istemci "Bu mesaj silindi" gösterir.
   * Web ile AYNI sözleşme (Instagram deseni, Efendim'in kararı Ş-27).
   */
  deletedAt: string | null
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
        .select('id, sender_id, body, created_at, read_at, deleted_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
      if (error) throw error

      const messages: ChatMessage[] = (data ?? []).map((m) => ({
        id: m.id as string,
        senderId: m.sender_id as string,
        body: m.body as string,
        createdAt: m.created_at as string,
        readAt: (m.read_at as string) ?? null,
        deletedAt: (m.deleted_at as string) ?? null,
      }))
      return { meId: me.id, messages }
    },
    staleTime: cacheFor('messages').staleTime,
    gcTime: cacheFor('messages').gcTime,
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
      if (!conversationId) throw new Error('Chat not found.')
      if (trimmed.length === 0) throw new Error('Cannot send an empty message.')
      if (trimmed.length > 2000) throw new Error('Mesaj en fazla 2000 karakter olabilir.')

      const { data, error } = await supabase.rpc('send_message', {
        p_conversation: conversationId,
        p_body: trimmed,
      })
      if (error || !data) throw new Error('Could not send the message. Try again.')
      return data as string
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['messages', conversationId] })
      qc.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}

/**
 * Gönderimi geri al — web ile AYNI `mesaji_geri_al` RPC (migration 0277).
 *
 * Instagram deseni: satır silinmez, `body` sunucuda boşaltılıp `deleted_at`
 * damgalanır; karşı tarafta "Bu mesaj silindi" kalır. Sohbet iki kişinin ortak
 * kaydı — satırı yok etmek karşı tarafın okuduğu akışı geçmişe dönük bozardı.
 *
 * ⚠ Yetki RPC'de: yalnız `sender_id = auth.uid()`. Canlıda sınandı, başkasının
 * mesajı denendiğinde `false` döndü (2026-08-15).
 */
export function useDeleteMessage(conversationId: string | null) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (messageId: string): Promise<void> => {
      const { data, error } = await supabase.rpc('mesaji_geri_al', {
        p_message_id: messageId,
      })
      if (error) throw new Error('Could not unsend the message. Try again.')
      // false = mesaj başkasının ya da zaten geri alınmış.
      if (data !== true) throw new Error('This message cannot be unsent.')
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

/** Sayfa boyutu — bir istekte kaç satır. Ekranı doldurup biraz artacak kadar. */
const HISTORY_PAGE_SIZE = 30

/**
 * Dinleme geçmişi — **sayfalanmış** (FAZ 3.8, bulgu M1).
 *
 * ⚠ Önceden `p_limit: 100` SABİTTİ ve sayfalama yoktu: 8.341 şarkılı
 *   kullanıcıda ilk açılış tek seferde 100 satır çekiyordu. Artık 30'ar
 *   satır; `FlatList` sona yaklaşınca sonrakini ister.
 *
 * Migration 0254 RPC'lere `p_offset` ekledi (ölçüldü: sayfa 1 ↔ 2 çakışma 0).
 */
export function useHistoryTop(tab: HistoryTab, period: HistoryPeriod, sort: HistorySort) {
  return useInfiniteQuery({
    queryKey: ['history-top', tab, period, sort],
    initialPageParam: 0,
    getNextPageParam: (sonSayfa: HistoryItem[], tumSayfalar) =>
      // Tam sayfa geldiyse devamı olabilir; eksikse liste bitti.
      sonSayfa.length < HISTORY_PAGE_SIZE ? undefined : tumSayfalar.length * HISTORY_PAGE_SIZE,
    queryFn: async ({ pageParam }): Promise<HistoryItem[]> => {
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
        p_limit: HISTORY_PAGE_SIZE,
        p_sort: sort,
        p_offset: pageParam,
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
    staleTime: cacheFor('daily').staleTime,
    gcTime: cacheFor('daily').gcTime,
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
    staleTime: cacheFor('library').staleTime,
    gcTime: cacheFor('library').gcTime,
  })
}
