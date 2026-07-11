import { type NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * FAZ R6 — MILESTONES anketi (§5.1): 4 cevap (Kariyer · Aşk · Sosyal · Vibe).
 *
 * Değerler anlatı motorunun preset tipleriyle BİREBİR aynı olmak zorunda —
 * DB'deki CHECK kısıtları da bunu koruyor. Motorun bilmediği bir değer girerse
 * anlatı üretimi "Missing narrative module" ile çöker.
 */

const CAREER = ['focused', 'chaotic', 'static', 'searching']
const LOVE = ['stormy', 'peaceful', 'lone_wolf', 'complicated']
const SOCIAL = ['lone_ranger', 'crowded', 'safe_harbor', 'selective']
const VIBE = ['transformation', 'struggle', 'pause', 'discovery']

export async function POST(req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await req.json()) as Partial<Record<string, string>>
  const { career, love, social, vibe } = body

  // Sunucu tarafı doğrulama: istemciye güvenmiyoruz. Geçersiz değer DB'ye ulaşırsa
  // CHECK zaten patlar, ama net bir 400 vermek teşhis edilebilir olmaktan iyidir.
  if (
    !career || !CAREER.includes(career) ||
    !love || !LOVE.includes(love) ||
    !social || !SOCIAL.includes(social) ||
    !vibe || !VIBE.includes(vibe)
  ) {
    return NextResponse.json({ error: 'invalid_answers' }, { status: 400 })
  }

  const supabase = await createClient()
  const { error } = await supabase.rpc('save_journey_milestones', {
    p_user_id: user.id,
    p_career: career,
    p_love: love,
    p_social: social,
    p_vibe: vibe,
  })

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
