'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import type { ActionResult } from '@/lib/social/onboarding'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S4 — Keşif aksiyonları (server action, ince sarmalayıcı).
//   requestMatch(candidateId)  → send_match_request RPC ("Tanış").
//   passCandidate(candidateId) → pass_candidate RPC ("Geç").
// Desen: onboarding.ts — ActionResult, requireAuth, supabase.rpc.
// ---------------------------------------------------------------------------

/** Basit UUID biçim kontrolü (RPC'ye çöp göndermeyelim). */
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Bir adaya eşleşme isteği gönderir (slot → 'requested'). */
export async function requestMatch(candidateId: string): Promise<ActionResult> {
  await requireAuth()

  if (!UUID_RE.test(candidateId)) {
    return { ok: false, error: 'Geçersiz aday.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('send_match_request', {
    p_candidate: candidateId,
  })

  if (error) {
    return { ok: false, error: 'İstek gönderilemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/** Bir adayı geçer (slottan düşer, öneriye kayar). */
export async function passCandidate(candidateId: string): Promise<ActionResult> {
  await requireAuth()

  if (!UUID_RE.test(candidateId)) {
    return { ok: false, error: 'Geçersiz aday.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('pass_candidate', {
    p_candidate: candidateId,
  })

  if (error) {
    return { ok: false, error: 'İşlem tamamlanamadı, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Öneriyi reddeder — **eşleşme reddinden AYRI** (FAZ EŞLEŞME-V2, FAZ 7).
 *
 * Efendim'in kararı (2026-08-10):
 *   *"Geçmişte eşleşmeyi reddettiğim biri burada çıkabilir sorun yok,
 *   önerilerde reddettiğim biri algoritmadan çıkar."*
 *
 * Yani iki red **birbirinden bağımsız**: `pass_candidate` eşleşme
 * havuzunu, bu ise öneri havuzunu etkiler. `dismiss_suggestion` RPC'si
 * `suggestion_passes` tablosuna yazar, `match_passes`'e DOKUNMAZ.
 *
 * ⚠ Kaza koruması **UI'da**: çağırmadan önce onay sorulmalı
 * (Efendim: *"elim çarpınca direkt gitmesin kazayla"*).
 */
export async function dismissSuggestion(candidateId: string): Promise<ActionResult> {
  await requireAuth()

  if (!UUID_RE.test(candidateId)) {
    return { ok: false, error: 'Geçersiz aday.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('dismiss_suggestion', {
    p_candidate: candidateId,
  })

  if (error) {
    return { ok: false, error: 'İşlem tamamlanamadı, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}
