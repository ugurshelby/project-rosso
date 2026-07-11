import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * MILESTONES anketi — YIL BAZLI + ÇOKLU SEÇİM (2026-07-12).
 *
 * Değerler anlatı motorunun preset tipleriyle BİREBİR aynı olmak zorunda; DB'deki
 * CHECK kısıtları da (migration 0069) bunu koruyor. Motorun bilmediği bir değer
 * girerse anlatı üretimi "Missing narrative module" ile çöker.
 *
 * Veri yetersiz bir yıla anket YAZILAMAZ — RPC bunu reddeder (Efendim: "olmayan
 * veri üstüne ben ne soru cevaplayacağım ki?"). Kapı hem burada hem DB'de.
 */

const CAREER = ['focused', 'chaotic', 'static', 'searching', 'new_start', 'burnt_out']
const LOVE = ['stormy', 'peaceful', 'lone_wolf', 'complicated', 'new_love', 'healing']
const SOCIAL = ['lone_ranger', 'crowded', 'safe_harbor', 'selective', 'drifting', 'rebuilding']
const VIBE = ['transformation', 'struggle', 'pause', 'discovery', 'momentum', 'reckoning']

/** 1-2 seçim, hepsi bilinen değer, tekrar yok. */
function validAxis(value: unknown, allowed: string[]): value is string[] {
  if (!Array.isArray(value)) return false
  if (value.length < 1 || value.length > 2) return false
  if (!value.every((v) => typeof v === 'string' && allowed.includes(v))) return false
  return new Set(value).size === value.length
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json()) as Record<string, unknown>
  const { year, career, love, social, vibe } = body

  if (typeof year !== 'number' || !Number.isInteger(year) || year < 2000 || year > 2100) {
    return NextResponse.json({ error: 'invalid_year' }, { status: 400 })
  }
  if (
    !validAxis(career, CAREER) ||
    !validAxis(love, LOVE) ||
    !validAxis(social, SOCIAL) ||
    !validAxis(vibe, VIBE)
  ) {
    return NextResponse.json({ error: 'invalid_answers' }, { status: 400 })
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('save_year_milestones', {
    p_user_id: user.id,
    p_year: year,
    p_career: career,
    p_love: love,
    p_social: social,
    p_vibe: vibe,
  })

  if (error) {
    // RPC "insufficient_data_for_year" derse bu bir kullanıcı hatası değil —
    // istemci sorulmaması gereken bir yılı göndermiş. 400 ile dürüstçe söyle.
    const insufficient = error.message.includes('insufficient_data_for_year')
    return NextResponse.json(
      { error: insufficient ? 'insufficient_data_for_year' : error.message },
      { status: insufficient ? 400 : 500 },
    )
  }
  return NextResponse.json({ ok: true })
}
