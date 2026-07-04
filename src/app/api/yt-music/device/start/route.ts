import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { workerSecretHeaders } from '@/lib/services/yt-music/client'

export async function POST(): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const workerUrl = process.env.YT_WORKER_URL ?? 'http://localhost:8000'

  try {
    const res = await fetch(`${workerUrl}/yt/oauth/device/start`, {
      method: 'POST',
      headers: workerSecretHeaders(),
    })
    if (!res.ok) {
      return NextResponse.json({ error: `Worker HTTP ${res.status}` }, { status: 502 })
    }
    const data = await res.json()
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'YT Music worker unavailable' }, { status: 502 })
  }
}
