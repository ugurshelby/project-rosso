import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

import { validateJsonBody } from '@/lib/security/validate'

const PreferencesSchema = z.object({
  include_incognito: z.boolean().optional(),
  collaborative_sync: z.boolean().optional(),
  locale: z.enum(['en', 'tr']).nullable().optional(),
})

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data } = await supabase
    .from('user_preferences')
    .select('include_incognito, collaborative_sync, locale')
    .eq('user_id', user.id)
    .single()

  return NextResponse.json({
    preferences: data ?? { include_incognito: false, collaborative_sync: false, locale: null },
  })
}

export async function PATCH(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const validation = await validateJsonBody(req, PreferencesSchema)
  if (!validation.ok) return validation.response

  const { error } = await supabase
    .from('user_preferences')
    .upsert({ user_id: user.id, ...validation.data }, { onConflict: 'user_id' })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ updated: true })
}
