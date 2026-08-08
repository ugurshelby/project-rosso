import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * Journey ritüeli — kilidi açan yeni akış (2026-07-14, Efendim'in fikri).
 * Otorite: docs/plans/active/recap-journey-buyuk-revizyon-plani.md §1
 *
 * Eski Milestones anketinden (year_milestones — anlatı içeriğini besler,
 * DOKUNULMADI) FARKLI bir katman: sabit KATEGORİ sorusu, kullanıcı YIL(LAR)
 * seçer. 5 soru cevaplanınca Journey kalıcı açılır (migration 0085/0087).
 *
 * Çoklu-yıl (0087): bir soruya birden fazla yıl seçilebilir — toggle_ritual_answer
 * her çağrıda o yılı ekler/kaldırır (istemci checkbox gibi kullanır).
 */

const QUESTION_KEYS = ['career_peak', 'lost_year', 'found_year', 'love_year', 'inward_year']

export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json()) as Record<string, unknown>
  const { questionKey, year } = body

  if (typeof questionKey !== 'string' || !QUESTION_KEYS.includes(questionKey)) {
    return NextResponse.json({ error: 'invalid_question_key' }, { status: 400 })
  }
  if (typeof year !== 'number' || !Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ error: 'invalid_year' }, { status: 400 })
  }

  const supabase = await createClient()
  const { data, error } = await supabase.rpc('toggle_ritual_answer', {
    p_user_id: user.id,
    p_question_key: questionKey,
    p_year: year,
  })

  if (error) {
    const insufficient = error.message.includes('insufficient_data_for_year')
    return NextResponse.json(
      { error: insufficient ? 'insufficient_data_for_year' : error.message },
      { status: insufficient ? 400 : 500 },
    )
  }
  return NextResponse.json({ ok: true, added: data })
}
