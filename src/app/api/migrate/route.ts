import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { migratePlaylist, listMigrationJobs } from '@/lib/migration/engine'
import { enqueueMigration } from '@/lib/migration/queue'
import { createClient } from '@/lib/supabase/server'

const StartMigrationSchema = z.object({
  playlistId: z.string().uuid(),
  playlistName: z.string().min(1).max(255),
  source: z.enum(['spotify', 'apple_music', 'yt_music']),
  target: z.enum(['spotify', 'apple_music', 'yt_music']),
  autoSync: z.boolean().optional().default(false),
})

export async function POST(req: Request) {
  const user = await requireAuth()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = StartMigrationSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request', details: parsed.error.flatten() }, { status: 422 })
  }

  const { playlistId, playlistName, source, target, autoSync } = parsed.data

  if (source === target) {
    return NextResponse.json({ error: 'Source and target must be different' }, { status: 422 })
  }

  try {
    /**
     * FAZ YT-2: "50'den uzunsa REDDET" kapısı KALKTI.
     *
     * Artık: bugünkü kapasiteye sığıyorsa HEMEN taşı (kullanıcı sonucu anında
     * görür — eski davranış korunur). Sığmıyorsa KUYRUĞA al, günlere yay.
     *
     * Kapasite = min(plan limiti − bugün kullanılan, YouTube havuzunda kalan).
     * Yalnız yt_music kotalı; Spotify/Apple'da böyle bir tavan yok.
     */
    const supabase = await createClient()

    const { count: trackCount } = await supabase
      .from('playlist_tracks')
      .select('track_id', { count: 'exact', head: true })
      .eq('playlist_id', playlistId)

    const total = trackCount ?? 0

    if (target === 'yt_music') {
      const { data: capacity } = await supabase.rpc('user_migration_capacity_today', {
        p_user_id: user.id,
      })
      const capToday = typeof capacity === 'number' ? capacity : 0

      if (total > capToday) {
        // Sığmıyor → kuyruğa. Kullanıcı ne kadar süreceğini UI'da görecek.
        const { queueId, totalTracks } = await enqueueMigration({
          userId: user.id,
          playlistId,
          playlistName,
          source,
          target,
          autoSync,
        })
        return NextResponse.json(
          { queued: true, queueId, totalTracks, capacityToday: capToday },
          { status: 202 }, // 202 Accepted: kabul edildi, henüz tamamlanmadı
        )
      }
    }

    const result = await migratePlaylist(user.id, playlistId, source, target, playlistName, { autoSync })
    return NextResponse.json(result, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Migration failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function GET() {
  await requireAuth()
  try {
    const jobs = await listMigrationJobs()
    return NextResponse.json({ jobs })
  } catch {
    return NextResponse.json({ error: 'Failed to list jobs' }, { status: 500 })
  }
}
