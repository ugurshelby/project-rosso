import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { isUuid } from '@/lib/security/route-params'

/**
 * FAZ R6 — "Bu recap'i sonuna kadar izledim" işareti.
 *
 * Musical Journey kilidi (§5.2) buna bakıyor: kullanıcının SAHİP OLDUĞU tüm yıllık
 * recap'ler izlenmiş olmalı. Story-deck kapanış kartına gelince çağrılır.
 *
 * RPC ayrıca recap'in gerçekten bu kullanıcıya ait olduğunu doğrular — kimse
 * başkasının recap'ini "izledim" diyerek kilidi açamaz.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { recapId } = (await req.json()) as { recapId?: string }
  if (!recapId || !isUuid(recapId)) {
    return NextResponse.json({ error: 'invalid_recap_id' }, { status: 400 })
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('mark_recap_viewed', {
    p_user_id: user.id,
    p_recap_id: recapId,
  })

  if (error) {
    // RPC 'not_found' atarsa recap bu kullanıcının değil — 404 dürüst cevap.
    const status = error.message.includes('not_found') ? 404 : 500
    return NextResponse.json({ error: error.message }, { status })
  }
  return NextResponse.json({ ok: true })
}
