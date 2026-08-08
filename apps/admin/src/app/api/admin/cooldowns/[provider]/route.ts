import { NextRequest, NextResponse } from 'next/server'
import { verifyAdminSession } from '@rosso/shared-admin-auth'
import { createServiceClient } from '@/lib/supabase/server'

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ provider: string }> }
) {
  const sessionToken = request.cookies.get('admin_session')?.value ?? ''
  if (!sessionToken || !(await verifyAdminSession(sessionToken))) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const { provider } = await params
  const client = await createServiceClient()
  const { error } = await client
    .from('api_cooldowns')
    .delete()
    .eq('provider', provider)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
