import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import { runGate, runSuggest } from '@/lib/rosetta/queries'

/**
 * GET /api/rosetta/gate?playlist=<id>&track=<id>   → tek şarkı kararı
 * GET /api/rosetta/gate?playlist=<id>&suggest=1    → genişletme adayları
 *
 * ⚠ Beta kilidi sayfayla AYNI fonksiyondan (`canUseRosetta`).
 * ⚠ Bu uç Spotify'a HİÇBİR ŞEY YAZMAZ — yalnız öneri döner. Dış dünyaya
 * yazma ayrı ve açık bir onay adımı gerektirir.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser()
  if (!user) return rosettaForbidden()
  if (!canUseRosetta(user.email)) return rosettaForbidden()

  const url = new URL(request.url)
  const playlistId = url.searchParams.get('playlist')
  const trackId = url.searchParams.get('track')
  const suggest = url.searchParams.get('suggest')

  if (!playlistId) {
    return NextResponse.json({ error: 'playlist_required' }, { status: 400 })
  }

  if (suggest) {
    const limitRaw = Number(url.searchParams.get('limit') ?? 25)
    const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 50) : 25
    const rows = await runSuggest(user.id, playlistId, limit)
    return NextResponse.json({ suggestions: rows })
  }

  if (!trackId) {
    return NextResponse.json({ error: 'track_or_suggest_required' }, { status: 400 })
  }

  const result = await runGate(user.id, playlistId, trackId)
  if (!result) {
    return NextResponse.json({ error: 'gate_failed' }, { status: 500 })
  }
  return NextResponse.json(result)
}
