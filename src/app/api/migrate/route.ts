import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { migratePlaylist, listMigrationJobs } from '@/lib/migration/engine'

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
