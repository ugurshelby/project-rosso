'use server'

import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S5 — Mesaj/comment aksiyonları (server action sarmalayıcıları).
//   Ağır iş + authz DB'deki SECURITY DEFINER RPC'lerde. Burada yalnız
//   requireAuth + rpc çağrısı + dostça hata çevirisi.
// ⚠️ GÜVENLİK: messages tablosuna DOĞRUDAN UPDATE YOK — okundu işareti yalnız
//   mark_message_read RPC ile (migration 0046: grant/RLS doğrudan update'i keser).
// Desen: src/lib/social/onboarding.ts (ActionResult)
// ---------------------------------------------------------------------------

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string }

/** Sohbete mesaj gönderir. Yeni mesajın id'sini döner. */
export async function sendMessage(
  conversationId: string,
  body: string,
): Promise<ActionResult<{ id: string }>> {
  await requireAuth()

  const trimmed = body.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: 'Boş mesaj gönderilemez.' }
  }
  if (trimmed.length > 2000) {
    return { ok: false, error: 'Mesaj en fazla 2000 karakter olabilir.' }
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('send_message', {
    p_conversation: conversationId,
    p_body: trimmed,
  })

  if (error || !data) {
    return { ok: false, error: 'Mesaj gönderilemedi, tekrar dene.' }
  }
  return { ok: true, data: { id: data } }
}

/**
 * Gönderilen mesajı geri alır (migration 0277 · `mesaji_geri_al`).
 *
 * Instagram deseni: satır SİLİNMEZ, `body` sunucuda boşaltılıp `deleted_at`
 * damgalanır — karşı tarafta "Bu mesaj silindi" kalır. Sohbet iki kişinin ortak
 * kaydı; satırı yok etmek karşı tarafın okuduğu akışı geçmişe dönük bozardı.
 *
 * ⚠️ Yetki RPC'de: yalnız `sender_id = auth.uid()`. Canlıda sınandı —
 * başkasının mesajı denendiğinde `false` döndü (2026-08-15).
 * RPC neden UPDATE politikası değil: doğrudan UPDATE vermek göndereni kendi
 * mesajının metnini İSTEDİĞİ GİBİ değiştirebilir yapardı (gönderdikten sonra
 * içeriği sessizce değiştirmek karşı tarafı yanıltma yüzeyi olurdu).
 */
export async function deleteMessage(messageId: string): Promise<ActionResult> {
  await requireAuth()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('mesaji_geri_al', {
    p_message_id: messageId,
  })

  if (error) {
    return { ok: false, error: 'Mesaj geri alınamadı, tekrar dene.' }
  }
  // RPC false döndüyse: mesaj başkasının ya da zaten geri alınmış.
  if (data !== true) {
    return { ok: false, error: 'Bu mesaj geri alınamaz.' }
  }
  return { ok: true, data: undefined }
}

/** Sohbeti bitirir (status='ended'; mesajlar kalır). */
export async function endConversation(
  conversationId: string,
): Promise<ActionResult> {
  await requireAuth()

  const supabase = await createClient()
  const { error } = await supabase.rpc('end_conversation', {
    p_conversation: conversationId,
  })

  if (error) {
    return { ok: false, error: 'Sohbet bitirilemedi, tekrar dene.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Bir mesajı okundu işaretler. Yalnız ALICI çağırabilir (RPC guard).
 * Doğrudan UPDATE değil — güvenlik nedeniyle SADECE bu RPC.
 */
export async function markRead(messageId: string): Promise<ActionResult> {
  await requireAuth()

  const supabase = await createClient()
  const { error } = await supabase.rpc('mark_message_read', {
    p_message: messageId,
  })

  if (error) {
    return { ok: false, error: 'Mesaj okundu işaretlenemedi.' }
  }
  return { ok: true, data: undefined }
}

/**
 * Comment'e yanıt verir. Kabul → sohbet açılır, conversation id döner.
 * Ret → boş/undefined döner (sohbet açılmaz).
 */
export async function respondComment(
  commentId: string,
  accept: boolean,
): Promise<ActionResult<{ conversationId: string | null }>> {
  await requireAuth()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('respond_comment', {
    p_comment: commentId,
    p_accept: accept,
  })

  if (error) {
    return {
      ok: false,
      error: accept
        ? 'İstek kabul edilemedi, tekrar dene.'
        : 'İstek reddedilemedi, tekrar dene.',
    }
  }

  // Kabul'de RPC conversation id döner; ret'te boş string/null gelebilir.
  const conversationId = accept && typeof data === 'string' && data.length > 0 ? data : null
  return { ok: true, data: { conversationId } }
}

/**
 * **Eşleşme isteğine** yanıt verir (Keşfet "Tanış" karşılığı).
 * Kabul → sohbet açılır, conversation id döner. Ret → null.
 *
 * ⚠ `respondComment` ile KARIŞTIRMA: o `comments` tablosunu, bu
 * `match_requests`'i işler. İkisi ayrı tanışma yolu (bkz. messages.ts
 * `MatchRequestInboxItem`). RPC sözleşmesi: `respond_match_request(p_request,
 * p_accept)` → uuid.
 */
export async function respondMatchRequest(
  requestId: string,
  accept: boolean,
): Promise<ActionResult<{ conversationId: string | null }>> {
  await requireAuth()

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('respond_match_request', {
    p_request: requestId,
    p_accept: accept,
  })

  if (error) {
    return {
      ok: false,
      error: accept
        ? 'İstek kabul edilemedi, tekrar dene.'
        : 'İstek reddedilemedi, tekrar dene.',
    }
  }

  const conversationId = accept && typeof data === 'string' && data.length > 0 ? data : null
  return { ok: true, data: { conversationId } }
}
