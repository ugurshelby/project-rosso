import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { connectAppleMusic, disconnectAppleMusic } from '@/lib/services/apple-music'

const connectSchema = z.object({
  musicUserToken: z.string().min(1),
})

export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const parsed = connectSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'musicUserToken required' }, { status: 422 })
  }

  try {
    const result = await connectAppleMusic(user.id, parsed.data.musicUserToken)
    return NextResponse.json(result)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Connection failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function DELETE(): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    await disconnectAppleMusic(user.id)
    return NextResponse.json({ success: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Disconnect failed'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
