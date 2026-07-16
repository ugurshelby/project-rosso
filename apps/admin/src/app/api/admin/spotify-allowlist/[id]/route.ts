import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth'
import { createServiceClient } from '@/lib/supabase/server'

/**
 * FAZ 6 — admin, bir erişim isteğinin durumunu ilerletir.
 *
 * Spotify allowlist'e ekleme burada YAPILMAZ (API yok — B17). Admin Spotify
 * Dashboard'a elle ekler, sonra burada "Eklendi" der. Sistem bir sonraki
 * senkronda doğrular ve durumu kendi 'active'e çeker.
 *
 * SPOTIFY_DEV_MODE_LIMIT — ana Rosso uygulamasındaki `src/lib/spotify/allowlist.ts`
 * ile senkron tutulmalı (B16/B17).
 */
const SPOTIFY_DEV_MODE_LIMIT = 5

const ALLOWED: readonly string[] = ['approved', 'rejected', 'pending']

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const sessionToken = request.cookies.get('admin_session')?.value ?? ''
  if (!sessionToken || !(await verifyAdminSession(sessionToken))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { id } = await params
  const body = (await request.json()) as { status?: string }
  const status = body.status ?? ''
  if (!ALLOWED.includes(status)) {
    return NextResponse.json({ error: 'invalid_status' }, { status: 400 })
  }

  const client = await createServiceClient()

  // Kapasite koruması: 5 dolu iken 6.'yı onaylamak Spotify'da zaten reddedilir,
  // panelde yalancı bir "eklendi" bırakmayalım.
  if (status === 'approved') {
    const { count } = await client
      .from('spotify_allowlist_requests')
      .select('id', { count: 'exact', head: true })
      .in('status', ['approved', 'active'])

    if ((count ?? 0) >= SPOTIFY_DEV_MODE_LIMIT) {
      return NextResponse.json(
        { error: 'capacity_full', limit: SPOTIFY_DEV_MODE_LIMIT },
        { status: 409 },
      )
    }
  }

  const { error } = await client
    .from('spotify_allowlist_requests')
    .update({
      status,
      approved_at: status === 'approved' ? new Date().toISOString() : null,
    })
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
