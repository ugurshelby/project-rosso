import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import { saveManifesto } from '@/lib/rosetta/queries'
import type { ManifestoPayload, RedLine, RedLineType } from '@/lib/rosetta/types'

/**
 * POST /api/rosetta/manifesto — global müzik manifestosu.
 *
 * ⚠ Beta kilidi sayfayla AYNI fonksiyondan geçer (`canUseRosetta`).
 *
 * ⚠ `hard_filters` TÜM playlist'lerin üstünde geçerli kırmızı çizgidir —
 * `rosetta_gate` bunları okur ve eşleşen şarkının skorunu HİÇ hesaplamaz.
 * Bu yüzden tip doğrulaması gevşek olamaz: geçersiz bir tip sessizce kabul
 * edilirse kullanıcı sınır koyduğunu SANIR ama bekçi onu hiç görmez.
 */

const VALID_RED_LINE_TYPES = new Set<RedLineType>([
  'artist',
  'genre',
  'tag',
  'year_before',
  'year_after',
])

const VALID_VOCAL = new Set(['male', 'female', 'any'])

function parseRedLines(input: unknown): RedLine[] | null {
  if (!Array.isArray(input)) return null
  const out: RedLine[] = []
  for (const item of input) {
    if (typeof item !== 'object' || item === null) return null
    const { type, value, note } = item as Record<string, unknown>
    if (typeof type !== 'string' || !VALID_RED_LINE_TYPES.has(type as RedLineType)) return null
    if (typeof value !== 'string' || value.trim().length === 0) return null
    out.push({
      type: type as RedLineType,
      value: value.trim(),
      ...(typeof note === 'string' && note.trim() ? { note: note.trim() } : {}),
    })
  }
  return out
}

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

  const { hard_filters, vocal_pref, era_bias, audio_prefs } = (body ?? {}) as Record<
    string,
    unknown
  >

  const filters = parseRedLines(hard_filters ?? [])
  if (!filters) {
    return NextResponse.json({ error: 'invalid_hard_filters' }, { status: 400 })
  }

  if (vocal_pref != null && (typeof vocal_pref !== 'string' || !VALID_VOCAL.has(vocal_pref))) {
    return NextResponse.json({ error: 'invalid_vocal_pref' }, { status: 400 })
  }

  const payload: ManifestoPayload = { hard_filters: filters }

  if (vocal_pref != null && vocal_pref !== 'any') {
    payload.vocal_pref = vocal_pref as 'male' | 'female'
  }

  // Dönem eğilimi: yalnız iki uç da makulse yazılır. Ters aralık (from > to)
  // sessizce kabul edilirse hiçbir şarkı eşleşmez ve kullanıcı sebebini
  // göremez — reddetmek daha dürüst.
  if (era_bias != null) {
    const { from, to } = (era_bias ?? {}) as Record<string, unknown>
    const f = typeof from === 'number' ? from : undefined
    const t = typeof to === 'number' ? to : undefined
    if (f != null && (f < 1900 || f > 2100)) {
      return NextResponse.json({ error: 'invalid_era_from' }, { status: 400 })
    }
    if (t != null && (t < 1900 || t > 2100)) {
      return NextResponse.json({ error: 'invalid_era_to' }, { status: 400 })
    }
    if (f != null && t != null && f > t) {
      return NextResponse.json({ error: 'invalid_era_range' }, { status: 400 })
    }
    if (f != null || t != null) {
      payload.era_bias = { ...(f != null ? { from: f } : {}), ...(t != null ? { to: t } : {}) }
    }
  }

  if (Array.isArray(audio_prefs)) {
    const prefs: { tag: string; note?: string }[] = []
    for (const item of audio_prefs) {
      if (typeof item !== 'object' || item === null) continue
      const { tag, note } = item as Record<string, unknown>
      if (typeof tag !== 'string' || !tag.trim()) continue
      prefs.push({
        tag: tag.trim(),
        ...(typeof note === 'string' && note.trim() ? { note: note.trim() } : {}),
      })
    }
    if (prefs.length) payload.audio_prefs = prefs
  }

  const ok = await saveManifesto(user.id, payload)
  if (!ok) return NextResponse.json({ error: 'save_failed' }, { status: 500 })

  return NextResponse.json({ ok: true, payload })
}
