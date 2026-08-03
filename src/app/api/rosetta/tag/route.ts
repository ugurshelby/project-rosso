import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import { addCustomTag } from '@/lib/rosetta/queries'
import type { TagFacet } from '@/lib/rosetta/types'

/**
 * POST /api/rosetta/tag — kullanıcının kendi çipini ekler.
 *
 * ⚠ Beta kilidi sayfayla AYNI fonksiyondan geçer (`canUseRosetta`).
 *
 * ⚠ `tag_key` üretimi burada DEĞİL, DB'de (0203 `rosetta_add_custom_tag`).
 * Normalizasyon iki yerde olsaydı biri değişince diğeri sessizce sapar ve aynı
 * çip iki anahtarla bölünürdü — imza da bölünür, motor yanlış öğrenir.
 */

const VALID_FACETS = new Set<TagFacet>(['emotion', 'context', 'atmosphere', 'sound'])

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

  const { label, facet } = (body ?? {}) as Record<string, unknown>

  if (typeof label !== 'string' || label.trim().length === 0) {
    return NextResponse.json({ error: 'invalid_label' }, { status: 400 })
  }
  if (label.trim().length > 40) {
    return NextResponse.json({ error: 'label_too_long' }, { status: 400 })
  }
  if (typeof facet !== 'string' || !VALID_FACETS.has(facet as TagFacet)) {
    return NextResponse.json({ error: 'invalid_facet' }, { status: 400 })
  }

  const tagKey = await addCustomTag(user.id, label.trim(), facet as TagFacet)
  if (!tagKey) {
    return NextResponse.json({ error: 'save_failed' }, { status: 500 })
  }

  return NextResponse.json({ ok: true, tag_key: tagKey, label: label.trim(), facet })
}
