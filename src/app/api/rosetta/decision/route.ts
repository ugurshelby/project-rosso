import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { createClient } from '@/lib/supabase/server'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import type { TrackDecision } from '@/lib/rosetta/types'

/**
 * POST /api/rosetta/decision — şarkı × playlist kararı.
 *
 * ⚠ Beta kilidi sayfayla AYNI fonksiyondan geçer (`canUseRosetta`).
 *
 * ⚠ Bu rota Spotify'a HİÇBİR ŞEY YAZMAZ. `add`/`remove` yalnız NİYET
 * kaydeder; dış dünyaya uygulama ayrı bir adımdır (`/api/rosetta/sync`).
 * Efendim'in kararı (2026-08-04): "önce onay ister sonra Rosso'dan çıkar,
 * senkron et diyince Spotify'da da çıkartılır."
 *
 * `never_suggest` ayrıca KÜRESEL listeye de yazılır: haftalık Discover'ın
 * playlist'i yoktur, playlist-bağlı karar oraya ulaşmaz.
 */

const VALID: ReadonlySet<string> = new Set<TrackDecision>([
  'never_suggest',
  'keep',
  'remove',
  'add',
])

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

  const { playlist_id, track_id, decision, note, global_never } = (body ?? {}) as Record<
    string,
    unknown
  >

  if (typeof playlist_id !== 'string' || !playlist_id) {
    return NextResponse.json({ error: 'invalid_playlist_id' }, { status: 400 })
  }
  if (typeof track_id !== 'string' || !track_id) {
    return NextResponse.json({ error: 'invalid_track_id' }, { status: 400 })
  }
  if (typeof decision !== 'string' || !VALID.has(decision)) {
    return NextResponse.json({ error: 'invalid_decision' }, { status: 400 })
  }

  const supabase = await createClient()

  // ⚠ Karar DEĞİŞİRSE `synced_at` sıfırlanır. Kullanıcı "çıkar" deyip
  // senkronladıktan sonra "yok, kalsın" derse eski `synced_at` kalırsa bir
  // sonraki "çıkar" kararı senkronlanmış görünür ve Spotify'a hiç gitmez.
  const { error } = await supabase.from('rosetta_track_decision').upsert(
    {
      user_id: user.id,
      playlist_id,
      track_id,
      decision,
      note: typeof note === 'string' && note.trim() ? note.trim() : null,
      synced_at: null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,playlist_id,track_id' },
  )

  if (error) {
    return NextResponse.json({ error: 'save_failed', detail: error.message }, { status: 500 })
  }

  // Küresel "bir daha önerme" — playlist'ten bağımsız.
  // ⚠ `global_never` açıkça istenmeli: kullanıcı "bu listeye önerme" ile
  // "hiçbir yerde önerme"yi ayırt edebilmeli.
  let globalSaved = false
  if (decision === 'never_suggest' && global_never === true) {
    const { error: gErr } = await supabase.from('rosetta_never_suggest').upsert(
      { user_id: user.id, track_id, reason: 'kullanıcı reddetti' },
      { onConflict: 'user_id,track_id' },
    )
    globalSaved = !gErr
  }

  return NextResponse.json({ ok: true, decision, global_never: globalSaved })
}

/**
 * DELETE /api/rosetta/decision — kararı geri al.
 *
 * ⚠ Yalnız SENKRONLANMAMIŞ kararı siler. Spotify'a uygulanmış bir çıkarma
 * "geri alınamaz" (şarkı zaten silindi); kaydı silmek kullanıcıya yanlış
 * bir geri-alma hissi verirdi.
 */
export async function DELETE(request: Request) {
  const user = await getCurrentUser()
  if (!user) return rosettaForbidden()
  if (!canUseRosetta(user.email)) return rosettaForbidden()

  const url = new URL(request.url)
  const playlistId = url.searchParams.get('playlist')
  const trackId = url.searchParams.get('track')

  if (!playlistId || !trackId) {
    return NextResponse.json({ error: 'missing_params' }, { status: 400 })
  }

  const supabase = await createClient()
  const { error, count } = await supabase
    .from('rosetta_track_decision')
    .delete({ count: 'exact' })
    .eq('user_id', user.id)
    .eq('playlist_id', playlistId)
    .eq('track_id', trackId)
    .is('synced_at', null)

  if (error) {
    return NextResponse.json({ error: 'delete_failed', detail: error.message }, { status: 500 })
  }

  // 0 satır: karar ya yoktu ya da zaten senkronlanmıştı. Bu bir hata değil ama
  // kullanıcıya "geri alındı" demek YANLIŞ olur.
  return NextResponse.json({ ok: true, reverted: (count ?? 0) > 0 })
}
