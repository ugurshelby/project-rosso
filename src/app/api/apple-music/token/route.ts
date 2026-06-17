import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getAppleDeveloperToken } from '@/lib/services/apple-music/jwt'

export async function GET(): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const token = await getAppleDeveloperToken()
    return NextResponse.json({ token })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to get Apple token'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
