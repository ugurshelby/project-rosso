import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

const PLATFORMS = ['spotify', 'apple_music', 'yt_music'] as const

const UpsertSyncRuleSchema = z.object({
  targetPlatforms: z.array(z.enum(PLATFORMS)).min(1),
  conflictPolicy: z.enum(['source_wins', 'union', 'manual']).default('source_wins'),
  enabled: z.boolean().default(true),
})

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth()
  const { id: playlistId } = await params
  const supabase = await createClient()

  // Verify playlist ownership
  const { data: playlist } = await supabase
    .from('playlists')
    .select('id, platform')
    .eq('id', playlistId)
    .eq('user_id', user.id)
    .single()

  if (!playlist) {
    return NextResponse.json({ error: 'Playlist not found' }, { status: 404 })
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = UpsertSyncRuleSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.flatten() }, { status: 422 })
  }

  const { targetPlatforms, conflictPolicy, enabled } = parsed.data

  // Apple as target with source_wins is not supported (append-only)
  if (conflictPolicy === 'source_wins' && targetPlatforms.includes('apple_music')) {
    return NextResponse.json(
      { error: 'Apple Music hedefinde source_wins desteklenmez — Apple yalnızca append-only. union veya manual seç.' },
      { status: 422 },
    )
  }

  // Check active sync rule limit (10 per user — Faz 5.7 snowball prevention)
  const { count } = await supabase
    .from('sync_rules')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', user.id)
    .eq('enabled', true)
    .neq('playlist_id', playlistId)

  const MAX_ACTIVE_RULES = 10
  if ((count ?? 0) >= MAX_ACTIVE_RULES && enabled) {
    return NextResponse.json(
      { error: `Aktif sync kuralı sınırına ulaştın (maks. ${MAX_ACTIVE_RULES}). Önce bir kuralı devre dışı bırak.` },
      { status: 422 },
    )
  }

  const { data: rule, error } = await supabase
    .from('sync_rules')
    .upsert(
      {
        user_id: user.id,
        playlist_id: playlistId,
        target_platforms: targetPlatforms,
        conflict_policy: conflictPolicy,
        enabled,
      },
      { onConflict: 'user_id,playlist_id' },
    )
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: 'Failed to save sync rule' }, { status: 500 })
  }

  return NextResponse.json({ rule }, { status: 201 })
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth()
  const { id: playlistId } = await params
  const supabase = await createClient()

  const { error } = await supabase
    .from('sync_rules')
    .delete()
    .eq('user_id', user.id)
    .eq('playlist_id', playlistId)

  if (error) {
    return NextResponse.json({ error: 'Failed to delete sync rule' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await requireAuth()
  const { id: playlistId } = await params
  const supabase = await createClient()

  const { data } = await supabase
    .from('sync_rules')
    .select(`
      id, target_platforms, conflict_policy, enabled, last_synced_at,
      sync_runs (
        id, status, added, removed, skipped_removals, errors, ran_at
      )
    `)
    .eq('user_id', user.id)
    .eq('playlist_id', playlistId)
    .order('ran_at', { referencedTable: 'sync_runs', ascending: false })
    .limit(5, { referencedTable: 'sync_runs' })
    .single()

  return NextResponse.json({ rule: data ?? null })
}
