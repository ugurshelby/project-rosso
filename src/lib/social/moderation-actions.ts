'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { CONSENT_TYPES, type ConsentType } from '@/lib/social/validation'
import type { ActionResult } from '@/lib/social/onboarding'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S6 — Gizlilik & güvenlik aksiyonları (server actions).
// Desen: onboarding.ts (ActionResult, requireAuth, supabase.rpc).
// Karar üretmez; canlı RPC + RLS'i sarmalar.
// ---------------------------------------------------------------------------

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Rapor yüzeyleri — DB report_target p_type ile birebir. */
export const REPORT_TARGET_TYPES = ['profile', 'comment', 'message'] as const
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number]

/** Kullanıcıya gösterilen rapor kategorileri (değer + Türkçe etiket). */
export const REPORT_CATEGORIES = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Taciz' },
  { value: 'inappropriate', label: 'Uygunsuz içerik' },
  { value: 'fake_profile', label: 'Sahte profil' },
  { value: 'other', label: 'Diğer' },
] as const

const REPORT_CATEGORY_VALUES = REPORT_CATEGORIES.map((c) => c.value) as string[]
const MAX_REPORT_DETAIL = 1000

/**
 * Bir kullanıcıyı engeller. block_user RPC follows'u iki yönlü siler.
 * Unblock ilişkiyi GERİ GETİRMEZ (Modül 3.4).
 */
export async function blockUser(targetUserId: string): Promise<ActionResult> {
  const user = await requireAuth()

  if (!UUID_RE.test(targetUserId)) {
    return { ok: false, error: 'Geçersiz kullanıcı.' }
  }
  if (targetUserId === user.id) {
    return { ok: false, error: 'Kendini engelleyemezsin.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('block_user', { p_target: targetUserId })
  if (error) {
    return { ok: false, error: 'Kullanıcı engellenemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/** Bir kullanıcının engelini kaldırır (eski takip geri gelmez). */
export async function unblockUser(targetUserId: string): Promise<ActionResult> {
  await requireAuth()

  if (!UUID_RE.test(targetUserId)) {
    return { ok: false, error: 'Geçersiz kullanıcı.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('unblock_user', { p_target: targetUserId })
  if (error) {
    return { ok: false, error: 'Engel kaldırılamadı, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Bir hedefi (profil / yorum / mesaj) raporlar.
 * report_target RPC (SECURITY DEFINER). Kategori beyaz listeden.
 */
export async function reportTarget(input: {
  type: ReportTargetType
  targetId: string
  category: string
  detail?: string
}): Promise<ActionResult> {
  await requireAuth()

  if (!REPORT_TARGET_TYPES.includes(input.type)) {
    return { ok: false, error: 'Geçersiz rapor türü.' }
  }
  if (!UUID_RE.test(input.targetId)) {
    return { ok: false, error: 'Geçersiz hedef.' }
  }
  if (!REPORT_CATEGORY_VALUES.includes(input.category)) {
    return { ok: false, error: 'Bir kategori seç.' }
  }

  const detail = (input.detail ?? '').trim().slice(0, MAX_REPORT_DETAIL)

  const supabase = await createClient()
  const { error } = await supabase.rpc('report_target', {
    p_type: input.type,
    p_target: input.targetId,
    p_category: input.category,
    p_detail: detail || undefined,
  })
  if (error) {
    return { ok: false, error: 'Rapor gönderilemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/** Keşfedilebilirlik durumunu günceller (social_profiles UPDATE, RLS sahibi). */
export async function setDiscoverable(
  discoverable: boolean,
): Promise<ActionResult> {
  const user = await requireAuth()
  const supabase = await createClient()

  const { error } = await supabase
    .from('social_profiles')
    .update({
      is_discoverable: discoverable,
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)
  if (error) {
    return { ok: false, error: 'Ayar güncellenemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Tek bir rıza tipini günceller (user_consents upsert; onConflict user_id,consent_type).
 * KVKK gereği kritik rızalar (music_processing / taste_profile) da kapatılabilir;
 * kullanıcı uyarısı UI'da gösterilir. Karar burada değil.
 */
export async function updateConsent(
  type: ConsentType,
  granted: boolean,
): Promise<ActionResult> {
  const user = await requireAuth()

  if (!(CONSENT_TYPES as readonly string[]).includes(type)) {
    return { ok: false, error: 'Geçersiz rıza tipi.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('user_consents').upsert(
    {
      user_id: user.id,
      consent_type: type,
      granted,
      granted_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,consent_type' },
  )
  if (error) {
    return { ok: false, error: 'Rıza güncellenemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}
