import 'server-only'

import { createClient, createServiceClient } from '@/lib/supabase/server'
import { getCurrentUser } from '@/lib/auth'
import { CONSENT_TYPES, type ConsentType } from '@/lib/social/validation'

// ---------------------------------------------------------------------------
// FAZ SOCIAL S6 — Gizlilik & Güvenlik okuma katmanı (server-only).
// Engellenenler listesi + keşfedilebilirlik + granular rıza durumları.
// Desen: profile.ts (server-only, try/catch, boş fallback).
//
// DİKKAT (blocklu kullanıcı adları): social_profiles_public VIEW block-filtreli
// olduğu için engellediğin kişi view'dan GELMEZ. Bu yüzden yalnız blocklu
// listedeki id→ad eşlemesini almak için service client ile SINIRLI okuma yapılır
// (yalnız user_id, username, display_name; yalnız bu id kümesi için).
// ---------------------------------------------------------------------------

export interface BlockedUser {
  userId: string
  username: string
  displayName: string | null
}

export interface PrivacySettings {
  isDiscoverable: boolean
  /** Her rıza tipi için granted durumu (varsayılan false). */
  consents: Record<ConsentType, boolean>
}

function emptyConsents(): Record<ConsentType, boolean> {
  return {
    music_processing: false,
    taste_profile: false,
    gender_pref_matching: false,
  }
}

/**
 * Oturumdaki kullanıcının engellediği kişiler.
 * blocks tablosu RLS gereği yalnız blocker'a kendi satırlarını gösterir.
 * Görünen adlar service client ile yalnız bu id kümesi için çekilir.
 */
export async function getBlockedUsers(): Promise<BlockedUser[]> {
  try {
    const supabase = await createClient()
    const viewer = await getCurrentUser()
    if (!viewer) return []

    const { data: blockRows } = await supabase
      .from('blocks')
      .select('blocked_id, created_at')
      .eq('blocker_id', viewer.id)
      .order('created_at', { ascending: false })

    const ids = (blockRows ?? [])
      .map((r) => r.blocked_id)
      .filter((id): id is string => Boolean(id))
    if (ids.length === 0) return []

    // Sınırlı service okuma — yalnız id→ad eşlemesi (block listesi görüntüsü).
    const service = await createServiceClient()
    const { data: profiles } = await service
      .from('social_profiles')
      .select('user_id, username, display_name')
      .in('user_id', ids)

    const byId = new Map(
      (profiles ?? []).map((p) => [
        p.user_id,
        { username: p.username, displayName: p.display_name },
      ]),
    )

    // blocks sırasını (en yeni önce) koru.
    return ids.map((id) => {
      const p = byId.get(id)
      return {
        userId: id,
        username: p?.username ?? 'bilinmiyor',
        displayName: p?.displayName ?? null,
      }
    })
  } catch {
    return []
  }
}

/**
 * Oturumdaki kullanıcının keşfedilebilirlik + rıza durumları.
 * social_profiles.is_discoverable (RLS sahibi okur) + user_consents (kendi satırları).
 */
export async function getPrivacySettings(): Promise<PrivacySettings> {
  const fallback: PrivacySettings = {
    isDiscoverable: true,
    consents: emptyConsents(),
  }

  try {
    const supabase = await createClient()
    const viewer = await getCurrentUser()
    if (!viewer) return fallback

    const [profileRes, consentRes] = await Promise.all([
      supabase
        .from('social_profiles')
        .select('is_discoverable')
        .eq('user_id', viewer.id)
        .maybeSingle(),
      supabase
        .from('user_consents')
        .select('consent_type, granted')
        .eq('user_id', viewer.id),
    ])

    const consents = emptyConsents()
    for (const row of consentRes.data ?? []) {
      if ((CONSENT_TYPES as readonly string[]).includes(row.consent_type)) {
        consents[row.consent_type as ConsentType] = row.granted
      }
    }

    return {
      isDiscoverable: profileRes.data?.is_discoverable ?? true,
      consents,
    }
  } catch {
    return fallback
  }
}
