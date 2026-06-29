import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const user = await requireAuth()
  const supabase = await createClient()

  const body = (await req.json()) as { displayName?: string }
  const name = (body.displayName ?? '').trim()

  if (!name || name.length < 2) {
    return NextResponse.json({ error: 'Kullanıcı adı en az 2 karakter olmalı' }, { status: 400 })
  }
  if (name.length > 32) {
    return NextResponse.json({ error: 'Kullanıcı adı en fazla 32 karakter olabilir' }, { status: 400 })
  }

  const { error } = await supabase.auth.updateUser({ data: { display_name: name } })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
