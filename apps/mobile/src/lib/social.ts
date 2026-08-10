/**
 * Sosyal modül — eşleşme slotları, istekler, aksiyonlar (FAZ 5).
 *
 * 🔴 NEDEN AYRI DOSYA: `queries.ts` 630+ satır; sosyal kendi alanı.
 *    Web karşılığı da ayrı: `src/lib/social/*`.
 *
 * Web ile AYNI RPC'ler çağrılır (karar-8) — mobil kendi mantığını kurmaz.
 */

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from './supabase'
import { cacheFor } from './cache-policy'

// ── Günlük eşleşme slotları ────────────────────────────────────────────────

export interface MatchSlot {
  candidateId: string
  username: string | null
  displayName: string | null
  age: number | null
  bio: string | null
  /**
   * 🔴 FAZ EŞLEŞME-V2 (2026-08-10): **null olabilir.** Ortak şarkı/sanatçı
   * yoksa RPC NULL döner ve yüzde HİÇ gösterilmez. `Math.round(Number(null))`
   * **NaN** verir — dönüştürmeden önce null kontrolü şart.
   */
  affinityPct: number | null
  sharedRare: string[]
  sharedArtistCount: number
  sharedTrackCount: number
  /** `active` → aksiyon alınabilir · `requested` → istek gönderilmiş. */
  state: 'active' | 'requested'
  /** ⚠ Kulvarlar kaldırıldı; yeni partiler `'score'` taşır. */
  matchType: 'now' | 'evergreen' | 'rare' | 'score'
}

/**
 * Günün eşleşmeleri — web `getMatchSlots()` karşılığı.
 *
 * ⚠ Uyum yüzdesi RPC'den HAZIR gelir (`_affinity_pct`); mobil yeniden
 *   hesaplamaz. 2026-08-07'de bu yüzde ham skordan üretildiği için herkeste
 *   %1 çıkıyordu — tek gösterim kaynağı kuralı bu yüzden var.
 */
export function useMatchSlots() {
  return useQuery({
    queryKey: ['match-slots'],
    queryFn: async (): Promise<MatchSlot[]> => {
      const { data: user } = await supabase.auth.getUser()
      if (!user.user) return []

      const { data, error } = await supabase.rpc('get_match_slots', {
        p_user_id: user.user.id,
      })
      if (error) throw error

      type Row = {
        candidate_id: string
        username: string | null
        display_name: string | null
        age: number | null
        bio: string | null
        state: string
        match_type: string
        now_affinity_pct: number | null
        shared_rare: unknown
        shared_artist_count: number | null
        shared_track_count: number | null
      }

      return ((data ?? []) as Row[]).map((r) => ({
        candidateId: r.candidate_id,
        username: r.username,
        displayName: r.display_name,
        age: r.age,
        bio: r.bio,
        // Üç kulvar da AYNI kaynaktan geliyor (0239 O5) — herhangi biri yeter.
        // 🔴 NULL korunur — NaN üretmemek için Number() ÖNCE null kontrolü.
        affinityPct: r.now_affinity_pct == null ? null : Math.round(Number(r.now_affinity_pct)),
        sharedRare: Array.isArray(r.shared_rare)
          ? (r.shared_rare as unknown[]).filter((v): v is string => typeof v === 'string')
          : [],
        sharedArtistCount: Number(r.shared_artist_count ?? 0),
        sharedTrackCount: Number(r.shared_track_count ?? 0),
        state: r.state === 'requested' ? 'requested' : 'active',
        matchType:
          r.match_type === 'evergreen' || r.match_type === 'rare' || r.match_type === 'score'
            ? r.match_type
            : 'now',
      }))
    },
    ...cacheFor('social'),
  })
}

// ── Gelen eşleşme istekleri ────────────────────────────────────────────────

export interface MatchRequest {
  requestId: string
  senderId: string
  username: string | null
  displayName: string | null
  age: number | null
  bio: string | null
  createdAt: string
  affinityPct: number | null
  sharedRare: string[]
  sharedArtistCount: number
  sharedTrackCount: number
}

/**
 * Bana gelen eşleşme istekleri — RPC `get_incoming_match_requests` (0247).
 *
 * ⚠ Bu RPC 0247'de eklendi çünkü `match_requests` tablosuna YAZILIYOR ama
 *   hiçbir ekran OKUMUYORDU — istekler boşluğa düşüyordu.
 */
export function useMatchRequests() {
  return useQuery({
    queryKey: ['match-requests'],
    queryFn: async (): Promise<MatchRequest[]> => {
      const { data, error } = await supabase.rpc('get_incoming_match_requests', {
        p_limit: 50,
      })
      if (error) throw error

      type Row = {
        request_id: string
        sender_id: string
        username: string | null
        display_name: string | null
        age: number | null
        bio: string | null
        created_at: string
        affinity_pct: number | null
        shared_rare: unknown
        shared_artist_count: number | null
        shared_track_count: number | null
      }

      return ((data ?? []) as Row[]).map((r) => ({
        requestId: r.request_id,
        senderId: r.sender_id,
        username: r.username,
        displayName: r.display_name,
        age: r.age,
        bio: r.bio,
        createdAt: r.created_at,
        affinityPct: r.affinity_pct === null ? null : Math.round(Number(r.affinity_pct)),
        sharedRare: Array.isArray(r.shared_rare)
          ? (r.shared_rare as unknown[]).filter((v): v is string => typeof v === 'string')
          : [],
        sharedArtistCount: Number(r.shared_artist_count ?? 0),
        sharedTrackCount: Number(r.shared_track_count ?? 0),
      }))
    },
    ...cacheFor('social'),
  })
}

// ── Aksiyonlar ─────────────────────────────────────────────────────────────

/**
 * "Tanış" — eşleşme isteği gönder.
 *
 * ⚠ Başarıdan sonra slot listesi VE istek listesi tazelenir: gönderilen
 *   istek karşı tarafta belirir, bizde slot `requested` olur.
 */
export function useRequestMatch() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (candidateId: string) => {
      // ⚠ RPC adı `send_match_request` — `request_match` DEĞİL. İlk yazımda
      //   tahmin etmiştim, canlı imza ölçümü düzeltti (RPC sözleşmesi
      //   tahmin edilmez: yanlış ad sessizce çalışmayan bir düğme bırakırdı).
      const { error } = await supabase.rpc('send_match_request', { p_candidate: candidateId })
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['match-slots'] })
      void qc.invalidateQueries({ queryKey: ['suggestions'] })
    },
  })
}

/**
 * "Geç" — adayı EŞLEŞME havuzundan çıkarır (`match_passes`).
 *
 * ⚠ 2026-08-10 (FAZ EŞLEŞME-V2): eski not *"D5 pas sinyali skora
 *   dönüyor (0246)"* ARTIK GEÇERSİZ — pas cezası kaldırıldı.
 *   Efendim: *"müzik zevkimiz uyuşsa bile ben birini dış görünüşü
 *   yüzünden beğenmemiş olabilirim; pas geçince sistemin bana müzik
 *   zevkime uymayanları göstermesi saçma."* Pas artık yalnız o adayı
 *   havuzdan çıkarır, başka hiçbir skoru etkilemez.
 *
 * 🔴 Öneri reddi AYRIDIR → `useDismissSuggestion`.
 */
export function usePassCandidate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (candidateId: string) => {
      const { error } = await supabase.rpc('pass_candidate', { p_candidate: candidateId })
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['match-slots'] })
      void qc.invalidateQueries({ queryKey: ['suggestions'] })
    },
  })
}

/**
 * Öneriyi reddet — **eşleşme "Geç"inden AYRI** (FAZ EŞLEŞME-V2, FAZ 7).
 *
 * `suggestion_passes` tablosuna yazar, `match_passes`'e DOKUNMAZ.
 * Efendim: *"geçmişte eşleşmeyi reddettiğim biri burada çıkabilir
 * sorun yok, önerilerde reddettiğim biri algoritmadan çıkar."*
 *
 * ⚠ Kaza koruması çağıranda: ekran önce `Alert` ile onay sormalı.
 */
export function useDismissSuggestion() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (candidateId: string) => {
      const { error } = await supabase.rpc('dismiss_suggestion', {
        p_candidate: candidateId,
      })
      if (error) throw error
    },
    onSuccess: () => {
      // Yalnız öneriler tazelenir — eşleşme slotları etkilenmez.
      void qc.invalidateQueries({ queryKey: ['suggestions'] })
    },
  })
}

/**
 * Gelen isteğe yanıt — kabul veya ret.
 *
 * Kabul edilirse sohbet açılır → `conversations` da tazelenir.
 */
export function useRespondMatchRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ requestId, accept }: { requestId: string; accept: boolean }) => {
      const { error } = await supabase.rpc('respond_match_request', {
        p_request: requestId,
        p_accept: accept,
      })
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['match-requests'] })
      void qc.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}

// ── Gelen tanışma istekleri (comments) ─────────────────────────────────────

export interface CommentRequest {
  commentId: string
  senderId: string
  username: string | null
  displayName: string | null
  body: string
  createdAt: string
}

/**
 * Bana gelen tanışma istekleri — profil üzerinden yazılan serbest metinler.
 *
 * ⚠ Okuma RPC'si YOK (ölçüldü): web de `comments` tablosunu doğrudan okuyor.
 *   RLS yalnız `receiver_id = auth.uid()` satırlarını döndürür.
 *
 * ⚠ Gönderen adları AYRI sorguda: `comments` tablosunda profil bilgisi yok,
 *   `social_profiles` ile birleştirilmesi gerekiyor. Tek tek çekmek N+1
 *   olurdu → tüm gönderenler TEK sorguda alınıyor.
 */
export function useCommentRequests() {
  return useQuery({
    queryKey: ['comment-requests'],
    queryFn: async (): Promise<CommentRequest[]> => {
      const { data: rows, error } = await supabase
        .from('comments')
        .select('id, body, created_at, sender_id')
        .eq('status', 'sent')
        .order('created_at', { ascending: false })

      if (error) throw error
      if (!rows || rows.length === 0) return []

      const senderIds = [...new Set(rows.map((r) => r.sender_id))]
      const { data: profiles } = await supabase
        .from('social_profiles')
        .select('user_id, username, display_name')
        .in('user_id', senderIds)

      const byId = new Map(
        (profiles ?? []).map((p) => [p.user_id, p as { username: string | null; display_name: string | null }]),
      )

      return rows.map((r) => {
        const prof = byId.get(r.sender_id)
        return {
          commentId: r.id,
          senderId: r.sender_id,
          username: prof?.username ?? null,
          displayName: prof?.display_name ?? null,
          body: r.body ?? '',
          createdAt: r.created_at,
        }
      })
    },
    ...cacheFor('social'),
  })
}

/** Tanışma isteğine yanıt — kabul veya ret. */
export function useRespondComment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ commentId, accept }: { commentId: string; accept: boolean }) => {
      const { error } = await supabase.rpc('respond_comment', {
        p_comment: commentId,
        p_accept: accept,
      })
      if (error) throw error
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['comment-requests'] })
      void qc.invalidateQueries({ queryKey: ['conversations'] })
    },
  })
}
