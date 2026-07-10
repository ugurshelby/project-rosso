'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { INTEREST_KEYS, PROMPT_KEYS } from '@/lib/social/profile-constants'

/**
 * FAZ PROFİL — Kendi profilini düzenleme aksiyonları (server actions).
 *   P2: top şarkı/sanatçı gizle/göster (profile_hidden_items).
 *   P3: kişisel bilgi (konum/üniversite/meslek), ilgi alanları, prompt'lar.
 * Hepsi kendi kaydına yazar (RLS auth.uid()=user_id); ince sarmalayıcı.
 */

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string }

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// ── P2: Top gizleme ─────────────────────────────────────────────────────────

/** Bir top öğesini gizle. track: item_key = track_id (uuid); artist: sanatçı adı. */
export async function hideProfileItem(
  itemType: 'track' | 'artist',
  itemKey: string,
): Promise<ActionResult> {
  const user = await requireAuth()
  const key = itemKey.trim()
  if (!key) return { ok: false, error: 'Geçersiz öğe.' }
  if (itemType === 'track' && !UUID_RE.test(key)) return { ok: false, error: 'Geçersiz şarkı.' }

  const supabase = await createClient()
  const { error } = await supabase.from('profile_hidden_items').upsert(
    { user_id: user.id, item_type: itemType, item_key: key },
    { onConflict: 'user_id,item_type,item_key' },
  )
  if (error) return { ok: false, error: 'Gizlenemedi, tekrar dene.' }
  return { ok: true, data: undefined }
}

/** Gizlemeyi geri al. */
export async function unhideProfileItem(
  itemType: 'track' | 'artist',
  itemKey: string,
): Promise<ActionResult> {
  const user = await requireAuth()
  const key = itemKey.trim()
  if (!key) return { ok: false, error: 'Geçersiz öğe.' }

  const supabase = await createClient()
  const { error } = await supabase.from('profile_hidden_items')
    .delete()
    .eq('user_id', user.id)
    .eq('item_type', itemType)
    .eq('item_key', key)
  if (error) return { ok: false, error: 'Geri alınamadı, tekrar dene.' }
  return { ok: true, data: undefined }
}

// ── P3: Kişisel bilgi ───────────────────────────────────────────────────────

export interface PersonalInfoInput {
  city?: string | null
  country?: string | null
  lat?: number | null
  lon?: number | null
  university?: string | null
  occupation?: string | null
}

/** Konum + üniversite/meslek güncelle (kendi social_profiles kaydı). */
export async function updatePersonalInfo(input: PersonalInfoInput): Promise<ActionResult> {
  const user = await requireAuth()
  const patch: {
    city?: string | null; country?: string | null; lat?: number | null
    lon?: number | null; university?: string | null; occupation?: string | null
  } = {}
  if ('city' in input) patch.city = input.city?.toString().slice(0, 80) || null
  if ('country' in input) patch.country = input.country?.toString().slice(0, 80) || null
  if ('lat' in input) patch.lat = typeof input.lat === 'number' ? input.lat : null
  if ('lon' in input) patch.lon = typeof input.lon === 'number' ? input.lon : null
  if ('university' in input) patch.university = input.university?.toString().slice(0, 120) || null
  if ('occupation' in input) patch.occupation = input.occupation?.toString().slice(0, 120) || null

  const supabase = await createClient()
  const { error } = await supabase.from('social_profiles').update(patch).eq('user_id', user.id)
  if (error) return { ok: false, error: 'Kaydedilemedi, tekrar dene.' }
  return { ok: true, data: undefined }
}

/** İlgi alanlarını ayarla (tüm seti değiştir; yalnız geçerli havuz anahtarları). */
export async function setInterests(keys: string[]): Promise<ActionResult> {
  const user = await requireAuth()
  const valid = Array.from(new Set(keys)).filter((k) => INTEREST_KEYS.includes(k)).slice(0, 12)

  const supabase = await createClient()
  await supabase.from('profile_interests').delete().eq('user_id', user.id)
  if (valid.length > 0) {
    const { error } = await supabase.from('profile_interests')
      .insert(valid.map((interest_key) => ({ user_id: user.id, interest_key })))
    if (error) return { ok: false, error: 'İlgi alanları kaydedilemedi.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Bir prompt cevabı ayarla/güncelle (boş answer → sil).
 * `trackId` verilirse cevap bir şarkıya bağlanır (kapak görseliyle gösterilir).
 */
export async function setPrompt(
  promptKey: string,
  answer: string,
  trackId?: string | null,
): Promise<ActionResult> {
  const user = await requireAuth()
  if (!PROMPT_KEYS.includes(promptKey)) return { ok: false, error: 'Geçersiz soru.' }
  const trimmed = answer.trim().slice(0, 200)
  if (trackId && !UUID_RE.test(trackId)) return { ok: false, error: 'Geçersiz şarkı.' }

  const supabase = await createClient()
  if (!trimmed) {
    await supabase.from('profile_prompts').delete().eq('user_id', user.id).eq('prompt_key', promptKey)
    return { ok: true, data: undefined }
  }
  const { error } = await supabase.from('profile_prompts').upsert(
    { user_id: user.id, prompt_key: promptKey, answer: trimmed, track_id: trackId ?? null },
    { onConflict: 'user_id,prompt_key' },
  )
  if (error) return { ok: false, error: 'Kaydedilemedi, tekrar dene.' }
  return { ok: true, data: undefined }
}

/** Kendi dinleme geçmişinde şarkı ara (prompt seçici için). */
export async function searchMyTracks(query: string): Promise<
  ActionResult<Array<{ trackId: string; title: string; artist: string }>>
> {
  const user = await requireAuth()
  const q = query.trim()
  if (q.length < 2) return { ok: true, data: [] }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('search_my_tracks', {
    p_user_id: user.id,
    p_query: q,
    p_limit: 20,
  })
  if (error) return { ok: false, error: 'Arama başarısız.' }

  const rows = (data ?? []) as Array<{
    track_id: string; track_title: string; artist_name: string
  }>
  return {
    ok: true,
    data: rows.map((r) => ({ trackId: r.track_id, title: r.track_title, artist: r.artist_name })),
  }
}
