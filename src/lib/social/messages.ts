import 'server-only'

import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S5 — Mesajlar okuma katmanı (server-only).
//   getConversations()  → sohbet listesi (karşı profil + son mesaj + okunmamış)
//   getConversation(id) → tek sohbet (mesajlar + karşı taraf meta)
//   getCommentInbox()   → bekleyen tanışma istekleri (comment'ler + gönderen)
// RLS zaten katılımcı/asimetri filtresi uygular; burada yalnız okuma + zenginleştirme.
// Karşı taraf fotoğrafı: profile_photos main → private bucket signed URL.
// Desen: src/lib/social/profile.ts
// ---------------------------------------------------------------------------

const SIGNED_URL_TTL = 60 * 60 // 1 saat

/** Block sonrası maskelenen görünen ad (§3.4 — Instagram davranışı). */
const BLOCKED_DISPLAY_NAME = 'Rosso Kullanıcısı'

/** Sohbet listesindeki tek satır. */
export interface ConversationSummary {
  id: string
  status: 'active' | 'ended'
  openedVia: string
  updatedAt: string
  /** Karşı tarafın kimliği */
  otherUserId: string
  otherUsername: string | null
  otherDisplayName: string | null
  otherAvatarUrl: string | null
  /** Son mesaj (yoksa null) */
  lastMessageBody: string | null
  lastMessageAt: string | null
  /** Son mesajı ben mi gönderdim? */
  lastMessageMine: boolean
  /** Bana gelen okunmamış mesaj sayısı */
  unreadCount: number
}

/** Tek sohbetin tam görünümü. */
export interface ConversationDetail {
  id: string
  status: 'active' | 'ended'
  openedVia: string
  /** Oturumdaki kullanıcının id'si (balon sağ/sol ayrımı için) */
  meId: string
  otherUserId: string
  otherUsername: string | null
  otherDisplayName: string | null
  otherAvatarUrl: string | null
  messages: ChatMessage[]
}

export interface ChatMessage {
  id: string
  senderId: string
  body: string
  createdAt: string
  readAt: string | null
  /**
   * Gönderen mesajı geri aldıysa dolu (migration 0277). Satır SİLİNMEZ —
   * sohbet iki kişinin ortak kaydı, satırı yok etmek karşı tarafın okuduğu
   * akışı geçmişe dönük bozardı. `body` sunucuda boşaltılmıştır; istemci
   * "Bu mesaj silindi" gösterir (Instagram deseni, Efendim'in kararı Ş-27).
   */
  deletedAt: string | null
}

/** Comment gelen kutusundaki bekleyen tek istek. */
export interface CommentInboxItem {
  id: string
  body: string
  createdAt: string
  senderId: string
  senderUsername: string | null
  senderDisplayName: string | null
  senderAvatarUrl: string | null
}

/**
 * Bana gelen bekleyen **eşleşme isteği** (Keşfet'teki "Tanış" karşılığı).
 *
 * ⚠ `comments` ile KARIŞTIRMA: iki ayrı tanışma yolu var —
 *   · profil → "Tanış" → `comments`        (serbest metin, mesajlı)
 *   · Keşfet → "Tanış" → `match_requests`  (mesajsız, uyum skorlu)
 * Bu tip ikincisi. 0247'ye kadar hiçbir ekranda gösterilmiyordu.
 */
export interface MatchRequestInboxItem {
  /** `respond_match_request(p_request, …)` bunu bekler. */
  requestId: string
  senderId: string
  senderUsername: string | null
  senderDisplayName: string | null
  senderAvatarUrl: string | null
  senderAge: number | null
  senderBio: string | null
  createdAt: string
  /** Keşfet ile AYNI kaynaktan (0239 O5) — iki yüzeyde farklı sayı çıkmaz. */
  affinityPct: number | null
  sharedRare: SharedRareItem[]
  sharedArtistCount: number
  sharedTrackCount: number
}

/** Ortak nadir şarkı/sanatçı kartı (Keşfet ile aynı şekil). */
export interface SharedRareItem {
  name?: string
  artist?: string
  [key: string]: unknown
}

interface PublicRow {
  user_id: string | null
  username: string | null
  display_name: string | null
}

type SupabaseServerClient = Awaited<ReturnType<typeof createClient>>

/**
 * Verilen user_id'lerin public profillerini (username/display_name) ve main
 * fotoğraf signed URL'lerini toplu çeker. Tek seferde map döner.
 */
async function loadProfiles(
  _supabase: SupabaseServerClient,
  userIds: string[],
): Promise<Map<string, { username: string | null; displayName: string | null; avatarUrl: string | null }>> {
  const map = new Map<
    string,
    { username: string | null; displayName: string | null; avatarUrl: string | null }
  >()
  const unique = Array.from(new Set(userIds)).filter(Boolean)
  if (unique.length === 0) return map

  const serviceClient = await createServiceClient()
  const [profilesRes, photosRes] = await Promise.all([
    serviceClient
      .from('social_profiles_public')
      .select('user_id, username, display_name')
      .in('user_id', unique),
    serviceClient
      .from('profile_photos')
      .select('user_id, storage_path')
      .in('user_id', unique)
      .eq('is_main', true),
  ])

  for (const row of (profilesRes.data ?? []) as PublicRow[]) {
    if (!row.user_id) continue
    map.set(row.user_id, {
      username: row.username,
      displayName: row.display_name,
      avatarUrl: null,
    })
  }

  // Fotoğrafları signed URL'e çevir (yalnız main).
  for (const photo of photosRes.data ?? []) {
    if (!photo.user_id || !photo.storage_path) continue
    const { data: signed } = await serviceClient.storage
      .from('profile-photos')
      .createSignedUrl(photo.storage_path, SIGNED_URL_TTL)
    const existing = map.get(photo.user_id)
    if (existing) existing.avatarUrl = signed?.signedUrl ?? null
  }

  return map
}

/**
 * Verilen karşı taraf id'lerinden hangileriyle `me` arasında (iki yönlü) block
 * olduğunu döner. `blocks` tablosunun RLS'i yalnız kendi attığım block'ları
 * gösterdiği için (bl_own: blocker_id = auth.uid()), "beni kim blokladı"
 * bilgisi ancak SECURITY DEFINER `are_blocked` RPC'siyle görülebilir (§3.4 —
 * block sonrası karşı taraf profilinin de gizlenmesi gerekiyor, tek yönlü
 * kontrol yetersiz kalırdı).
 */
async function loadBlockedSet(
  supabase: SupabaseServerClient,
  meId: string,
  otherIds: string[],
): Promise<Set<string>> {
  const unique = Array.from(new Set(otherIds)).filter(Boolean)
  const blocked = new Set<string>()
  if (unique.length === 0) return blocked

  const results = await Promise.all(
    unique.map((id) => supabase.rpc('are_blocked', { a: meId, b: id })),
  )
  results.forEach((res, i) => {
    if (res.data === true) blocked.add(unique[i])
  })
  return blocked
}

/**
 * Oturumdaki kullanıcının tüm sohbetleri — son mesaj + okunmamış sayısı +
 * karşı taraf profili ile. En son etkinliğe göre sıralı (updated_at desc).
 * Hata/oturumsuz → boş dizi.
 */
export async function getConversations(): Promise<ConversationSummary[]> {
  try {
    const supabase = await createClient()
    const me = await getCurrentUser()
    if (!me) return []

    // RLS zaten yalnız katılımcı olduğum sohbetleri döner.
    const { data: convos } = await supabase
      .from('conversations')
      .select('id, status, opened_via, updated_at, user_a, user_b')
      .order('updated_at', { ascending: false })

    if (!convos || convos.length === 0) return []

    const otherIds = convos.map((c) => (c.user_a === me.id ? c.user_b : c.user_a))
    const [profiles, blockedSet] = await Promise.all([
      loadProfiles(supabase, otherIds),
      loadBlockedSet(supabase, me.id, otherIds),
    ])

    // Her sohbet için son mesaj + okunmamış sayısını paralel çek.
    const summaries = await Promise.all(
      convos.map(async (c): Promise<ConversationSummary> => {
        const otherUserId = c.user_a === me.id ? c.user_b : c.user_a
        const prof = blockedSet.has(otherUserId) ? null : profiles.get(otherUserId)

        const [lastRes, unreadRes] = await Promise.all([
          supabase
            .from('messages')
            .select('body, created_at, sender_id, deleted_at')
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
          status: (c.status === 'ended' ? 'ended' : 'active'),
          openedVia: c.opened_via,
          updatedAt: c.updated_at,
          otherUserId,
          otherUsername: prof?.username ?? null,
          otherDisplayName: prof?.displayName ?? (blockedSet.has(otherUserId) ? BLOCKED_DISPLAY_NAME : null),
          otherAvatarUrl: prof?.avatarUrl ?? null,
          // Geri alınmış mesaj listede BOŞ görünmesin (body sunucuda boşaltılır).
          lastMessageBody: lastRes.data
            ? (lastRes.data.deleted_at ? 'Bu mesaj silindi' : lastRes.data.body)
            : null,
          lastMessageAt: lastRes.data?.created_at ?? null,
          lastMessageMine: lastRes.data?.sender_id === me.id,
          unreadCount: unreadRes.count ?? 0,
        }
      }),
    )

    return summaries
  } catch (error) {
    console.error('[Social:Messages] getConversations error:', error)
    return []
  }
}

/**
 * Tek sohbetin mesajları + karşı taraf meta. Sohbet yoksa / katılımcı değilsem
 * (RLS boş döner) null → çağıran taraf notFound().
 */
export async function getConversation(
  conversationId: string,
): Promise<ConversationDetail | null> {
  try {
    const supabase = await createClient()
    const me = await getCurrentUser()
    if (!me) return null

    const { data: convo } = await supabase
      .from('conversations')
      .select('id, status, opened_via, user_a, user_b')
      .eq('id', conversationId)
      .maybeSingle()

    if (!convo) return null

    const otherUserId = convo.user_a === me.id ? convo.user_b : convo.user_a
    const [profiles, blockedSet] = await Promise.all([
      loadProfiles(supabase, [otherUserId]),
      loadBlockedSet(supabase, me.id, [otherUserId]),
    ])
    const isBlocked = blockedSet.has(otherUserId)
    const prof = isBlocked ? null : profiles.get(otherUserId)

    const { data: msgs } = await supabase
      .from('messages')
      .select('id, sender_id, body, created_at, read_at, deleted_at')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })

    const messages: ChatMessage[] = (msgs ?? []).map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      body: m.body,
      createdAt: m.created_at,
      readAt: m.read_at,
      deletedAt: m.deleted_at,
    }))

    return {
      id: convo.id,
      status: convo.status === 'ended' ? 'ended' : 'active',
      openedVia: convo.opened_via,
      meId: me.id,
      otherUserId,
      otherUsername: prof?.username ?? null,
      otherDisplayName: prof?.displayName ?? (isBlocked ? BLOCKED_DISPLAY_NAME : null),
      otherAvatarUrl: prof?.avatarUrl ?? null,
      messages,
    }
  } catch (error) {
    console.error('[Social:Messages] getConversation error:', error)
    return null
  }
}

/**
 * Bekleyen tanışma istekleri (comment'ler) — bana gelen, status='sent'.
 * RLS asimetriyi (§3.2) zaten uygular. En yeniden eskiye.
 * Hata/oturumsuz → boş dizi.
 */
export async function getCommentInbox(): Promise<CommentInboxItem[]> {
  try {
    const supabase = await createClient()
    const me = await getCurrentUser()
    if (!me) return []

    const { data: rows } = await supabase
      .from('comments')
      .select('id, body, created_at, sender_id')
      .eq('receiver_id', me.id)
      .eq('status', 'sent')
      .order('created_at', { ascending: false })

    if (!rows || rows.length === 0) return []

    const senderIds = rows.map((r) => r.sender_id)
    const profiles = await loadProfiles(supabase, senderIds)

    return rows.map((r): CommentInboxItem => {
      const prof = profiles.get(r.sender_id)
      return {
        id: r.id,
        body: r.body,
        createdAt: r.created_at,
        senderId: r.sender_id,
        senderUsername: prof?.username ?? null,
        senderDisplayName: prof?.displayName ?? null,
        senderAvatarUrl: prof?.avatarUrl ?? null,
      }
    })
  } catch (error) {
    console.error('[Social:Messages] getCommentInbox error:', error)
    return []
  }
}

/** `get_incoming_match_requests` ham satırı (0247 sözleşmesi). */
interface MatchRequestRow {
  request_id: string
  sender_id: string
  username: string | null
  display_name: string | null
  age: number | null
  bio: string | null
  main_photo_path: string | null
  created_at: string
  affinity_pct: number | null
  shared_rare: SharedRareItem[] | null
  shared_artist_count: number | null
  shared_track_count: number | null
}

/**
 * Bana gelen bekleyen **eşleşme istekleri** (Keşfet "Tanış" karşılığı).
 *
 * ⚠ 0247 öncesi bu veri HİÇBİR ekranda gösterilmiyordu: `match_requests`
 * `src/` altında bir kez bile geçmiyordu. Keşfet'in ana aksiyonu karşı tarafa
 * ulaşmıyordu — kabul RPC'si (`respond_match_request`) hazır olduğu hâlde.
 *
 * Fotoğraf `main_photo_path` → private bucket signed URL (`loadProfiles`
 * deseni; burada tek sorgudan geldiği için doğrudan imzalanıyor).
 * Hata/oturumsuz → boş dizi.
 */
export async function getMatchRequestInbox(): Promise<MatchRequestInboxItem[]> {
  try {
    const supabase = await createClient()
    const me = await getCurrentUser()
    if (!me) return []

    const { data, error } = await supabase.rpc('get_incoming_match_requests', {
      p_limit: 50,
    })
    if (error || !data) return []

    const rows = data as MatchRequestRow[]
    if (rows.length === 0) return []

    // Fotoğrafları signed URL'e çevir (RPC yalnız storage_path döner).
    const signed = await Promise.all(
      rows.map(async (r) => {
        if (!r.main_photo_path) return null
        const { data: url } = await supabase.storage
          .from('profile-photos')
          .createSignedUrl(r.main_photo_path, SIGNED_URL_TTL)
        return url?.signedUrl ?? null
      }),
    )

    return rows.map((r, i): MatchRequestInboxItem => ({
      requestId: r.request_id,
      senderId: r.sender_id,
      senderUsername: r.username,
      senderDisplayName: r.display_name,
      senderAvatarUrl: signed[i],
      senderAge: r.age,
      senderBio: r.bio,
      createdAt: r.created_at,
      affinityPct: r.affinity_pct,
      sharedRare: Array.isArray(r.shared_rare) ? r.shared_rare : [],
      sharedArtistCount: r.shared_artist_count ?? 0,
      sharedTrackCount: r.shared_track_count ?? 0,
    }))
  } catch (error) {
    console.error('[Social:Messages] getMatchRequestInbox error:', error)
    return []
  }
}
