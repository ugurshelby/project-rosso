import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { syncRecentlyPlayed } from '@/lib/services/spotify-sync-recently-played'

export async function POST(_req: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await syncRecentlyPlayed(user.id, { force: true })
  return NextResponse.json(result)
}

export async function GET(_req: Request) {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const result = await syncRecentlyPlayed(user.id, { force: true })
  return NextResponse.json(result)
}
