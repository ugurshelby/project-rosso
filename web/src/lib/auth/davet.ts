import 'server-only'
import { z } from 'zod'
import { createServiceClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/observability/logger'

/**
 * Davet listeli kayıt kapısı (migration 0359) — sunucu yardımcıları.
 *
 * `izinli_eposta` yalnız service_role'e açıktır; istemci hiçbir zaman doğrudan okumaz/yazmaz.
 * `sahip=true` satırı sistem sahibidir: yalnız o davet/arkadaş yönetimi yapabilir.
 */

/** Sahibin ekleyebileceği davetli sayısı. Spotify Development Mode, Client ID başına 5 kullanıcıya
 *  izin verir (sahip + 4 davetli). */
export const MAX_DAVET = 4

export const DavetEpostaSemasi = z.string().trim().toLowerCase().min(3).max(254).email()

export interface DavetSatiri {
  email: string
  sahip: boolean
  created_at: string
}

export interface DavetliDetay {
  email: string
  createdAt: string
  userId: string | null
  displayName: string | null
  spotifyConnected: boolean
  spotifyEmail: string | null
  lastSyncedAt: string | null
  byocClientId: string | null
  byocVerified: boolean
}

export async function sahipMi(eposta: string | null | undefined): Promise<boolean> {
  const e = (eposta ?? '').trim().toLowerCase()
  if (!e) return false
  const supabase = await createServiceClient()
  const { data } = await supabase
    .from('izinli_eposta')
    .select('email')
    .eq('email', e)
    .eq('sahip', true)
    .maybeSingle()
  return Boolean(data)
}

/** E-posta izinli listedeyse (sahip veya davetli) paylaşılan Spotify uygulamasını kullanabilir. */
export async function paylasilanAppUyesiMi(eposta: string | null | undefined): Promise<boolean> {
  const e = (eposta ?? '').trim().toLowerCase()
  if (!e) return false
  const supabase = await createServiceClient()
  const { data, error } = await supabase
    .from('izinli_eposta')
    .select('email')
    .eq('email', e)
    .maybeSingle()
  if (error) {
    await systemLog({
      operation: 'paylasilan_app_uyelik',
      severity: 'error',
      errorCode: typeof error.code === 'string' ? error.code : undefined,
      errorMessage:
        typeof error.message === 'string' ? error.message : 'izinli_eposta sorgusu başarısız',
    })
    return false
  }
  return Boolean(data)
}

export async function davetleriListele(): Promise<DavetSatiri[]> {
  const supabase = await createServiceClient()
  const { data } = await supabase
    .from('izinli_eposta')
    .select('email, sahip, created_at')
    .order('sahip', { ascending: false })
    .order('created_at', { ascending: true })
  return (data ?? []) as DavetSatiri[]
}

/**
 * Sahibin davet ettiği arkadaşların tam kurulum durumunu döner
 * (hesap açıldı mı, Spotify bağlı mı, özel Client ID atanmış mı).
 * Client Secret ASLA okunmaz / dönmez.
 */
export async function davetDetaylariniListele(): Promise<DavetliDetay[]> {
  const supabase = await createServiceClient()
  const liste = (await davetleriListele()).filter((s) => !s.sahip)
  if (liste.length === 0) return []

  const { data: usersPage } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 })
  const usersByEmail = new Map<string, { id: string; displayName: string | null }>()
  for (const u of usersPage?.users ?? []) {
    const mail = (u.email ?? '').trim().toLowerCase()
    if (!mail) continue
    const rawName = u.user_metadata?.display_name
    usersByEmail.set(mail, {
      id: u.id,
      displayName: typeof rawName === 'string' && rawName.trim() ? rawName.trim() : null,
    })
  }

  const userIds = liste
    .map((s) => usersByEmail.get(s.email.toLowerCase())?.id)
    .filter((id): id is string => Boolean(id))

  const connByUser = new Map<string, { isActive: boolean; spotifyEmail: string | null; lastSyncedAt: string | null }>()
  const byocByUser = new Map<string, { clientId: string; verified: boolean }>()

  if (userIds.length > 0) {
    const [{ data: conns }, { data: byocs }] = await Promise.all([
      supabase
        .from('platform_connections')
        .select('user_id, is_active, spotify_email, last_synced_at')
        .eq('platform', 'spotify')
        .in('user_id', userIds),
      supabase
        .from('spotify_byoc_credentials')
        .select('user_id, client_id, verified_at')
        .in('user_id', userIds),
    ])

    for (const c of conns ?? []) {
      connByUser.set(c.user_id, {
        isActive: Boolean(c.is_active),
        spotifyEmail: c.spotify_email ?? null,
        lastSyncedAt: c.last_synced_at ?? null,
      })
    }
    for (const b of byocs ?? []) {
      byocByUser.set(b.user_id, {
        clientId: b.client_id,
        verified: Boolean(b.verified_at),
      })
    }
  }

  return liste.map((s) => {
    const authUser = usersByEmail.get(s.email.toLowerCase()) ?? null
    const conn = authUser ? connByUser.get(authUser.id) : undefined
    const byoc = authUser ? byocByUser.get(authUser.id) : undefined
    return {
      email: s.email,
      createdAt: s.created_at,
      userId: authUser?.id ?? null,
      displayName: authUser?.displayName ?? null,
      spotifyConnected: Boolean(conn?.isActive),
      spotifyEmail: conn?.spotifyEmail ?? null,
      lastSyncedAt: conn?.lastSyncedAt ?? null,
      byocClientId: byoc?.clientId ?? null,
      byocVerified: Boolean(byoc?.verified),
    }
  })
}
