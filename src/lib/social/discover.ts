import 'server-only'

import { createClient, createServiceClient } from '@/lib/supabase/server'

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
  /**
   * Uyum yüzdesi 5-95. UI'da SADECE "uyum %" — asla "percentile".
   *
   * 🔴 `null` OLABİLİR (FAZ EŞLEŞME-V2, 2026-08-10): ortak şarkı/sanatçı
   * yoksa `_affinity_pct_v2` NULL döner ve **yüzde GÖSTERİLMEZ**.
   * Sebep: eski sistemde ortak noktası sıfır olan 351 çift ortalama %45
   * uyum görüyordu — davranış sinyali tek başına konuşuyordu. Bu yalandı.
   *
   * ⚠ `Math.round(null)` **0** verir; yani NULL'u sayıya çevirmek
   * "yüzde yok" yerine "%0 uyum" gösterir. Okuyucu bunu ayırmalı.
   * Öneri sekmesinde her zaman null: orada müzik örtüşmesi ölçülmüyor.
   */
  affinityPct: number | null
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
  /**
   * ⚠ FAZ EŞLEŞME-V2 (2026-08-10): **kulvarlar KALDIRILDI.** Motor artık
   * tek skor üretiyor; bu alan `'score'` da olabilir. Aşağıdaki üç yüzde
   * alanı **aynı değeri** taşır — sözleşme uğruna duruyorlar, FAZ 9'da
   * düşecekler.
   */
  matchType: 'now' | 'evergreen' | 'rare' | 'score'
  /** ⚠ Üçü aynı değer. `null` = ortak nokta yok, yüzde gösterilmez. */
  nowAffinityPct: number | null
  /** ⚠ Üçü aynı değer (bkz. `nowAffinityPct`). */
  evergreenAffinityPct: number | null
  /** ⚠ Üçü aynı değer (bkz. `nowAffinityPct`). */
  rareAffinityPct: number | null
  /** ⚠ FAZ 4'ten beri **ortak ŞARKI sayısı** taşır (eski: şerit örtüşmesi). */
  nowOverlap: number
  /** ⚠ FAZ 4'ten beri **ortak SANATÇI sayısı** taşır. */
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
  _supabase: Awaited<ReturnType<typeof createClient>>,
  paths: (string | null | undefined)[],
): Promise<Map<string, string>> {
  const unique = Array.from(
    new Set(paths.filter((p): p is string => typeof p === 'string' && p.length > 0)),
  )
  const result = new Map<string, string>()
  if (unique.length === 0) return result

  const serviceClient = await createServiceClient()
  const { data } = await serviceClient.storage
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
      // ⚠ FAZ EŞLEŞME-V2: kulvarlar kaldırıldı, üç kolon da AYNI değeri
      //   taşıyor (0261). Kulvar seçimi artık anlamsız — doğrudan okunur.
      // 🔴 NULL korunur: `Math.round` YAPILMAZ, çünkü null'ı 0'a çevirip
      //   "%0 uyum" göstermek "yüzde yok"tan farklı bir yalandır.
      affinityPct: r.now_affinity_pct ?? null,
      sharedRare: parseSharedRare(r.shared_rare),
      sharedArtistCount: r.shared_artist_count ?? 0,
      sharedTrackCount: r.shared_track_count ?? 0,
      matchType:
        r.match_type === 'evergreen' || r.match_type === 'rare' || r.match_type === 'score'
          ? r.match_type
          : 'now',
      // ⚠ Üçü de aynı değer (kulvarlar kaldırıldı). Sözleşme uğruna
      //   duruyorlar; FAZ 9'da düşecekler.
      nowAffinityPct: r.now_affinity_pct ?? null,
      evergreenAffinityPct: r.evergreen_affinity_pct ?? null,
      rareAffinityPct: r.rare_affinity_pct ?? null,
      nowOverlap: r.now_overlap,
      evergreenOverlap: r.evergreen_overlap,
      rareScore: r.rare_score,
      state: r.state === 'requested' ? 'requested' : 'active',
    }))

    return { available: true, slots }
  } catch (error) {
    console.error('[Social:Discover] getMatchSlots error:', error)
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
      // 🔴 FAZ EŞLEŞME-V2: öneride uyum yüzdesi HER ZAMAN null. Burada
      //   müzik örtüşmesi değil, sosyal yakınlık + dinleme alışkanlığı
      //   ölçülüyor; bir yüzde basmak "zevkiniz %X uyuşuyor" yanılgısı
      //   üretirdi. Ortak sayıları ayrıca taşınıyor (aşağıda).
      affinityPct: r.affinity_pct ?? null,
      sharedRare: parseSharedRare(r.shared_rare),
      sharedArtistCount: r.shared_artist_count ?? 0,
      sharedTrackCount: r.shared_track_count ?? 0,
      // ⚠ Kaynak artık 'social_2' | 'social_3' | 'behavior' (0260).
      //   Eski 'contrast' değeri üretilmiyor; sosyal olmayan her şey
      //   'behavior' → UI'da 'contrast' kovasına düşer (keşif anlamı aynı).
      source: r.source === 'social_2' || r.source === 'social_3' ? 'social' : 'contrast',
    }))

    return { available: true, suggestions }
  } catch (error) {
    console.error('[Social:Discover] getSuggestions error:', error)
    return { available: false, suggestions: [] }
  }
}
