import 'server-only'

import { createClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'

// ---------------------------------------------------------------------------
// Navbar/bottom-nav bildirim rozeti — Mesajlar ikonunda okunmamış sayısı.
//   Okunmamış mesajlar (messages.read_at IS NULL, benim göndermediğim) +
//   bekleyen tanışma istekleri (comments.status='sent', bana gelen).
// RLS zaten katılımcı/alıcı filtresini uygular; burada yalnız sayaç.
// ---------------------------------------------------------------------------

export async function getUnreadMessageCount(): Promise<number> {
  try {
    const supabase = await createClient()
    const me = await getCurrentUser()
    if (!me) return 0

    // RLS (mg_select) zaten yalnızca benim konuşmalarımdaki satırları döndürür —
    // ek bir user_a/user_b filtresine gerek yok.
    const [unreadMessages, pendingComments] = await Promise.all([
      supabase
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .neq('sender_id', me.id)
        .is('read_at', null),
      supabase
        .from('comments')
        .select('id', { count: 'exact', head: true })
        .eq('receiver_id', me.id)
        .eq('status', 'sent'),
    ])

    return (unreadMessages.count ?? 0) + (pendingComments.count ?? 0)
  } catch {
    return 0
  }
}
