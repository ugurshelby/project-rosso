import 'server-only'

import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S4 — Keşif (Discover) okuma katmanı (server-only).
//   getMatchSlots()  → günlük 5 eşleşme slotu (get_match_slots RPC).
//   getSuggestions() → öneri havuzu (get_suggestions RPC).
// Her ikisi de main_photo_path (private bucket) için signed URL üretir.
// Desen: profile.ts — typed interface + try/catch + available bayrağı.
// ---------------------------------------------------------------------------

const PHOTO_BUCKET = 'profile-photos'
const SIGNED_URL_TTL = 60 * 60 // 1 saat

/** Nadir ortak sanatçı listesi — konuşma başlatıcı chip'ler (JSONB string dizisi). */
function parseSharedRare(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)
}

/** Bir slot/öneri kartının ortak alanları. */
export interface DiscoverCandidate {
  candidateId: string
  username: string
  displayName: string | null
  age: number | null
  bio: string | null
  /** Ana foto signed URL (yoksa null → monogram fallback). */
  avatarUrl: string | null
  /** Uyum yüzdesi 0-100. UI'da SADECE "uyum %" — asla "percentile". */
  affinityPct: number
  /** Nadir ortak sanatçılar (en fazla 3). */
  sharedRare: string[]
  /** Toplam ortak sanatçı sayısı (§2.1 kart kırılımı — "X ortak sanatçı"). */
  sharedArtistCount: number
  /** Toplam ortak şarkı sayısı (§2.1 kart kırılımı — "Y ortak şarkı"). */
  sharedTrackCount: number
  /**
   * Öneri kaynağı (Karar #7, V1=D — bkz. docs/plans/active/karar-7-zit-kutup-oneri-motoru.md).
   * 'social'   → takip grafiğinin 2. derece bağlantısı (birincil besleme).
   * 'contrast' → zıt-kutup fallback'i (sosyal aday < 3 ise genre_contrast sıralı,
   *              yalnız MatchSlot'tan gelmez, DiscoverCandidate'a özel).
   * Eşleşme slotlarında (MatchSlot) bu alan yok — yalnız öneri havuzunda anlamlı.
   */
  source?: 'social' | 'contrast'
}

/**
 * Eşleşme slotu — üç kulvar (Şu An / Değişmeyenler / Nadir Ortak) AYRI ayrı
 * skorlanır ve gösterilir (Efendim kararı, 2026-07-13 — bkz.
 * docs/plans/active/eslesme-motoru-uc-kulvar-plani.md §3.6-3.7). `matchType`
 * hangi kulvarın bu adayı öne çıkardığını (hero) işaretler; üçünün de yüzdesi
 * ayrı ayrı UI'a taşınır — kulvarlar arasında ortalama alınmaz.
 */
export interface MatchSlot extends DiscoverCandidate {
  /** Hero kulvar — bu adayın havuza hangi kulvardan girdiği. */
  matchType: 'now' | 'evergreen' | 'rare'
  /** 'Şu An' kulvarının uyum yüzdesi (0-100). */
  nowAffinityPct: number
  /** 'Değişmeyenler' kulvarının uyum yüzdesi (0-100). */
  evergreenAffinityPct: number
  /** 'Nadir Ortak' kulvarının uyum yüzdesi (0-100). */
  rareAffinityPct: number
  /** 'now' şeridi örtüşmesi (Şu An), ham skor. */
  nowOverlap: number
  /** evergreen şeridi örtüşmesi (Değişmeyenler), ham skor. */
  evergreenOverlap: number
  /** Nadir ortak sanatçı skoru (0-1, min-max normalize), ham skor. */
  rareScore: number
  /** Slot durumu: 'active' (aksiyon bekliyor) | 'requested' (istek gönderilmiş). */
  state: 'active' | 'requested'
}

export interface MatchSlotsResult {
  available: boolean
  slots: MatchSlot[]
}

export interface SuggestionsResult {
  available: boolean
  suggestions: DiscoverCandidate[]
}

/**
 * Verilen storage path listesi için toplu signed URL üretir.
 * Boş/eksik path'ler atlanır; hata durumunda ilgili giriş null kalır.
 */
async function signPhotoPaths(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const unique = Array.from(
    new Set(paths.filter((p): p is string => typeof p === 'string' && p.length > 0)),
  )
  const result = new Map<string, string>()
  if (unique.length === 0) return result

  const { data } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(unique, SIGNED_URL_TTL)

  if (data) {
    for (const entry of data) {
      if (entry.path && entry.signedUrl) result.set(entry.path, entry.signedUrl)
    }
  }
  return result
}

/**
 * Günlük eşleşme slotlarını çeker (get_match_slots).
 * Hata / boş durumda available=false, boş dizi döner.
 */
export async function getMatchSlots(): Promise<MatchSlotsResult> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_match_slots')

    if (error || !data) return { available: false, slots: [] }

    const signed = await signPhotoPaths(
      supabase,
      data.map((r) => r.main_photo_path),
    )

    const slots: MatchSlot[] = data.map((r) => ({
      candidateId: r.candidate_id,
      username: r.username,
      displayName: r.display_name,
      age: r.age,
      bio: r.bio,
      avatarUrl: r.main_photo_path ? signed.get(r.main_photo_path) ?? null : null,
      // Genel "uyum %" olarak hero kulvarınkini kullan (DiscoverCandidate.affinityPct).
      affinityPct: Math.round(
        r.match_type === 'now'
          ? r.now_affinity_pct
          : r.match_type === 'evergreen'
            ? r.evergreen_affinity_pct
            : r.rare_affinity_pct,
      ),
      sharedRare: parseSharedRare(r.shared_rare),
      sharedArtistCount: r.shared_artist_count ?? 0,
      sharedTrackCount: r.shared_track_count ?? 0,
      matchType: r.match_type === 'evergreen' || r.match_type === 'rare' ? r.match_type : 'now',
      nowAffinityPct: Math.round(r.now_affinity_pct),
      evergreenAffinityPct: Math.round(r.evergreen_affinity_pct),
      rareAffinityPct: Math.round(r.rare_affinity_pct),
      nowOverlap: r.now_overlap,
      evergreenOverlap: r.evergreen_overlap,
      rareScore: r.rare_score,
      state: r.state === 'requested' ? 'requested' : 'active',
    }))

    return { available: true, slots }
  } catch {
    return { available: false, slots: [] }
  }
}

/**
 * Öneri havuzunu çeker (get_suggestions). Varsayılan 12.
 * Hata / boş durumda available=false, boş dizi döner.
 */
export async function getSuggestions(limit = 12): Promise<SuggestionsResult> {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_suggestions', { p_limit: limit })

    if (error || !data) return { available: false, suggestions: [] }

    const signed = await signPhotoPaths(
      supabase,
      data.map((r) => r.main_photo_path),
    )

    const suggestions: DiscoverCandidate[] = data.map((r) => ({
      candidateId: r.candidate_id,
      username: r.username,
      displayName: r.display_name,
      age: r.age,
      bio: r.bio,
      avatarUrl: r.main_photo_path ? signed.get(r.main_photo_path) ?? null : null,
      affinityPct: Math.round(r.affinity_pct),
      sharedRare: parseSharedRare(r.shared_rare),
      sharedArtistCount: r.shared_artist_count ?? 0,
      sharedTrackCount: r.shared_track_count ?? 0,
      source: r.source === 'contrast' ? 'contrast' : 'social',
    }))

    return { available: true, suggestions }
  } catch {
    return { available: false, suggestions: [] }
  }
}
