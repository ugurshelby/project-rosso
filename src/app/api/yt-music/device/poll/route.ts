import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { encrypt } from '@/lib/crypto/token-cipher'
import { workerSecretHeaders } from '@/lib/services/yt-music/client'

const PollBodySchema = z.object({
  device_code: z.string().min(1),
})

interface WorkerPollResult {
  status: 'success' | 'pending' | 'error'
  access_token?: string
  refresh_token?: string
  expires_in?: number
  error?: string
}

export async function POST(req: Request): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = PollBodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 422 })
  }

  const workerUrl = process.env.YT_WORKER_URL ?? 'http://localhost:8000'

  let data: WorkerPollResult
  try {
    const res = await fetch(`${workerUrl}/yt/oauth/device/poll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...workerSecretHeaders() },
      body: JSON.stringify({ device_code: parsed.data.device_code }),
    })
    if (!res.ok) {
      return NextResponse.json({ error: `Worker HTTP ${res.status}` }, { status: 502 })
    }
    data = (await res.json()) as WorkerPollResult
  } catch {
    return NextResponse.json({ error: 'YT Music worker unavailable' }, { status: 502 })
  }

  if (data.status !== 'success') {
    return NextResponse.json({ status: data.status, error: data.error })
  }

  if (!data.access_token) {
    return NextResponse.json({ status: 'error', error: 'Missing access_token' })
  }

  const supabase = await createClient()
  const { error: dbError } = await supabase
    .from('platform_connections')
    .upsert(
      {
        user_id: user.id,
        platform: 'yt_music',
        access_token: encrypt(data.access_token),
        refresh_token: data.refresh_token ? encrypt(data.refresh_token) : null,
        token_expires: new Date(Date.now() + (data.expires_in ?? 3600) * 1000).toISOString(),
        is_active: true,
        connected_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,platform' },
    )

  if (dbError) {
    return NextResponse.json({ status: 'error', error: 'Failed to save connection' }, { status: 500 })
  }

  return NextResponse.json({ status: 'success' })
}
