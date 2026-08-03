import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { createClient } from '@/lib/supabase/server'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import type { Season } from '@/lib/rosetta/types'

/**
 * POST /api/rosetta/annotate — şarkı/sanatçı/playlist etiketle.
 *
 * ⚠ Beta kilidi sayfayla AYNI fonksiyondan geçer (`canUseRosetta`). Sayfayı
 * kilitleyip API'yi açık bırakmak kilidi hiç koymamakla aynıdır.
 *
 * Etiket değişince o etiketin imzası yeniden hesaplanır (0197) — mihenk taşı
 * eklendiğinde bekçi anında güncel davranır, cron beklenmez.
 */

const VALID_TARGETS = new Set(['track', 'artist', 'playlist'])
const VALID_SEASONS = new Set<Season>(['yaz', 'sonbahar', 'kis', 'ilkbahar'])

export async function POST(request: Request) {
  const user = await getCurrentUser()
  if (!user) return rosettaForbidden()
  if (!canUseRosetta(user.email)) return rosettaForbidden()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 })
  }

  const {
    target_type,
    target_id,
    tags,
    energy,
    hour_hint,
    season,
    story,
    is_anchor,
    is_exception,
    exception_note,
  } = (body ?? {}) as Record<string, unknown>

  if (typeof target_type !== 'string' || !VALID_TARGETS.has(target_type)) {
    return NextResponse.json({ error: 'invalid_target_type' }, { status: 400 })
  }
  if (typeof target_id !== 'string' || target_id.length === 0) {
    return NextResponse.json({ error: 'invalid_target_id' }, { status: 400 })
  }
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== 'string')) {
    return NextResponse.json({ error: 'invalid_tags' }, { status: 400 })
  }
  if (season != null && !VALID_SEASONS.has(season as Season)) {
    return NextResponse.json({ error: 'invalid_season' }, { status: 400 })
  }
  if (energy != null && (typeof energy !== 'number' || energy < 1 || energy > 10)) {
    return NextResponse.json({ error: 'invalid_energy' }, { status: 400 })
  }
  if (hour_hint != null && (typeof hour_hint !== 'number' || hour_hint < 0 || hour_hint > 23)) {
    return NextResponse.json({ error: 'invalid_hour' }, { status: 400 })
  }

  const supabase = await createClient()

  // ⚠ ÖNCEKİ hâli oku — imza tazelemesi için şart. Kullanıcı mihenk taşını
  // KALDIRDIĞINDA ya da çip çıkardığında, artık listede olmayan etiketin imzası
  // da yeniden hesaplanmalı. Yalnız yeni etiketlere bakmak, kaldırılan etiketin
  // imzasını eski hâlinde dondurur (motor silinmiş bir örnekten öğrenmeye
  // devam eder).
  const { data: previous } = await supabase
    .from('rosetta_annotation')
    .select('tags, is_anchor')
    .eq('user_id', user.id)
    .eq('target_type', target_type)
    .eq('target_id', target_id)
    .maybeSingle()

  const { error } = await supabase.from('rosetta_annotation').upsert(
    {
      user_id: user.id,
      target_type,
      target_id,
      tags: tags as string[],
      energy: (energy as number) ?? null,
      hour_hint: (hour_hint as number) ?? null,
      season: (season as Season) ?? null,
      story: (story as string) ?? null,
      is_anchor: Boolean(is_anchor),
      is_exception: Boolean(is_exception),
      exception_note: (exception_note as string) ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,target_type,target_id' },
  )

  if (error) {
    return NextResponse.json({ error: 'save_failed', detail: error.message }, { status: 500 })
  }

  // İmza tazelemesi — hangi etiketler etkilendi?
  //
  // İmzayı besleyen tek şey mihenk taşı şarkılardır (0197). Bu yüzden imza
  // ANCAK şu üç durumda değişir:
  //   · şarkı mihenk taşı OLDU        → yeni çiplerinin imzası değişir
  //   · şarkı mihenk taşı OLMAKTAN ÇIKTI → eski çiplerinin imzası değişir
  //   · mihenk taşıyken ÇİPLERİ değişti → hem eklenen hem çıkarılanlar
  //
  // ⚠ Eskiden yalnız `is_anchor && yeni çipler` tazeleniyordu. Kullanıcı
  // işareti kaldırdığında ya da bir çipi çıkardığında o etiketin imzası eski
  // hâlinde donuyordu — motor artık var olmayan bir örnekten öğrenmeye devam
  // ediyordu. İki tarafın BİRLEŞİMİ alınır.
  const wasAnchor = Boolean(previous?.is_anchor)
  const nowAnchor = Boolean(is_anchor)
  const affected = new Set<string>()

  if (target_type === 'track' && (wasAnchor || nowAnchor)) {
    if (nowAnchor) for (const t of tags as string[]) affected.add(t)
    if (wasAnchor) for (const t of previous?.tags ?? []) affected.add(t)
  }

  const rebuilt: string[] = []
  for (const tag of affected) {
    const { error: sigErr } = await supabase.rpc('rosetta_build_tag_signature', {
      p_user_id: user.id,
      p_tag_key: tag,
    })
    if (!sigErr) rebuilt.push(tag)
  }

  return NextResponse.json({ ok: true, signatures_rebuilt: rebuilt })
}
