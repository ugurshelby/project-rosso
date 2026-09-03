'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * FAZ SOCIAL — Profil kartı aksiyonları (takip / tanışma / mesaj açma).
 * Hepsi ince sarmalayıcı: yetkilendirme + SECURITY DEFINER RPC çağrısı.
 * Desen: onboarding.ts / message-actions.ts (ActionResult).
 */

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string }

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** Takip et (karşılıklı olursa sohbet arka planda açılır — RPC halleder). */
export async function followUser(targetId: string): Promise<ActionResult> {
  await requireAuth()
  if (!UUID_RE.test(targetId)) return { ok: false, error: 'Geçersiz hedef.' }

  const supabase = await createClient()
  const { error } = await supabase.rpc('follow_user', { p_target: targetId })
  if (error) {
    return { ok: false, error: 'Takip edilemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/** Takibi bırak. */
export async function unfollowUser(targetId: string): Promise<ActionResult> {
  await requireAuth()
  if (!UUID_RE.test(targetId)) return { ok: false, error: 'Geçersiz hedef.' }

  const supabase = await createClient()
  const { error } = await supabase.rpc('unfollow_user', { p_target: targetId })
  if (error) {
    return { ok: false, error: 'Takip bırakılamadı, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Tanışma mesajı (takipsiz saygılı intro — §3.2). 2. ret sonrası engellenir
 * (RPC guard); o durumda dostça hata döner.
 */
export async function sendComment(
  targetId: string,
  body: string,
): Promise<ActionResult> {
  await requireAuth()
  if (!UUID_RE.test(targetId)) return { ok: false, error: 'Geçersiz hedef.' }
  const trimmed = body.trim()
  if (trimmed.length < 1 || trimmed.length > 500) {
    return { ok: false, error: 'Message must be 1–500 characters.' }
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('send_comment', {
    p_target: targetId,
    p_body: trimmed,
  })
  if (error) {
    if (error.message.includes('comment_limit_reached')) {
      return { ok: false, error: 'Bu kişiye artık tanışma mesajı gönderemezsin.' }
    }
    if (error.message.includes('blocked')) {
      return { ok: false, error: 'Bu kişiyle iletişim kurulamıyor.' }
    }
    return { ok: false, error: 'Couldn’t send the message. Try again.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Karşılıklı takipte sohbeti aç (veya var olanı getir). conversation id döner
 * → çağıran taraf /messages/[id]'e yönlendirir.
 */
export async function openConversation(
  targetId: string,
): Promise<ActionResult<{ conversationId: string }>> {
  await requireAuth()
  if (!UUID_RE.test(targetId)) return { ok: false, error: 'Geçersiz hedef.' }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('open_or_get_conversation', {
    p_target: targetId,
  })
  if (error || !data) {
    if (error?.message.includes('not_mutual')) {
      return { ok: false, error: 'Sohbet için karşılıklı takip gerekir.' }
    }
    if (error?.message.includes('blocked')) {
      return { ok: false, error: 'Bu kişiyle iletişim kurulamıyor.' }
    }
    return { ok: false, error: 'Sohbet açılamadı, tekrar dene.' }
  }
  return { ok: true, data: { conversationId: data } }
}
