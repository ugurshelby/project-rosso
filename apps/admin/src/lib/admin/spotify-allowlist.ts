import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Spotify Dev Mode kabul tavanı — ana Rosso uygulamasındaki
 * `src/lib/spotify/allowlist.ts`'teki sabitle senkron tutulmalı (B16/B17).
 */
const SPOTIFY_DEV_MODE_LIMIT = 5

/**
 * FAZ 6 — admin panelinin Spotify kabul kuyruğu okuması.
 *
 * Kapasite: Dev Mode tavanı 5. "Dolu" sayılan, Spotify Dashboard'a fiilen
 * eklenmiş olanlar (approved + active). `pending` henüz eklenmedi — yer işgal
 * etmez, sıradadır.
 */

export interface AllowlistRow {
  id: string
  user_id: string
  spotify_email: string | null
  spotify_user_id: string | null
  status: 'pending' | 'approved' | 'active' | 'rejected'
  requested_at: string
  /** Rosso kaydındaki e-posta — Spotify'ınkinden FARKLI olabilir. */
  rosso_email: string | null
}

export interface SpotifyCapacity {
  used: number
  limit: number
  pending: number
  full: boolean
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = SupabaseClient<any, any, any>

export async function getSpotifyAllowlist(client: Client): Promise<{
  capacity: SpotifyCapacity
  rows: AllowlistRow[]
}> {
  const { data } = await client
    .from('spotify_allowlist_requests')
    .select('id, user_id, spotify_email, spotify_user_id, status, requested_at')
    .order('requested_at', { ascending: false })

  const raw = (data ?? []) as Omit<AllowlistRow, 'rosso_email'>[]

  // Rosso e-postasını auth'tan çekiyoruz (profiles'ta tutulmuyor): Spotify
  // /v1/me 403 verdiyse spotify_email boştur ve admin'in kişiye ulaşabileceği
  // tek adres budur.
  const emailByUser = new Map<string, string | null>()
  if (raw.length > 0) {
    const { data: usersData } = await client.auth.admin.listUsers({ perPage: 500 })
    for (const u of usersData?.users ?? []) {
      emailByUser.set(u.id, u.email ?? null)
    }
  }

  const rows: AllowlistRow[] = raw.map((r) => ({
    ...r,
    rosso_email: emailByUser.get(r.user_id) ?? null,
  }))

  const used = rows.filter((r) => r.status === 'approved' || r.status === 'active').length
  const pending = rows.filter((r) => r.status === 'pending').length

  return {
    capacity: {
      used,
      limit: SPOTIFY_DEV_MODE_LIMIT,
      pending,
      full: used >= SPOTIFY_DEV_MODE_LIMIT,
    },
    rows,
  }
}
