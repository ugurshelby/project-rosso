import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth/index'
import { createClient } from '@/lib/supabase/server'
import { canUseRosetta, rosettaForbidden } from '@/lib/rosetta/access'
import type { Json } from '@rosso/shared-types'
import type { PlaylistClass, RedLine, SeekingTag } from '@/lib/rosetta/types'

/**
 * POST /api/rosetta/constitution — playlist anayasasını kaydet.
 *
 * ⚠ Beta kilidi sayfayla AYNI fonksiyondan (`canUseRosetta`).
 */

const VALID_CLASSES = new Set<PlaylistClass>([
  'mood',
  'activity',
  'collection',
  'artist',
  'dynamic',
  'genre',
])

const VALID_RED_LINE_TYPES = new Set(['artist', 'genre', 'year_before', 'year_after', 'tag'])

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

  const { playlist_id, playlistClass, purpose, red_lines, seeking, dna_statement } = (body ??
    {}) as Record<string, unknown>

  if (typeof playlist_id !== 'string' || playlist_id.length === 0) {
    return NextResponse.json({ error: 'invalid_playlist_id' }, { status: 400 })
  }
  if (typeof playlistClass !== 'string' || !VALID_CLASSES.has(playlistClass as PlaylistClass)) {
    return NextResponse.json({ error: 'invalid_class' }, { status: 400 })
  }

  // Kırmızı çizgi doğrulaması: geçersiz tip sessizce kabul edilirse kural
  // hiç tetiklenmez ve kullanıcı sınır koyduğunu SANIR — en tehlikeli hata.
  const lines = (red_lines ?? []) as RedLine[]
  if (!Array.isArray(lines)) {
    return NextResponse.json({ error: 'invalid_red_lines' }, { status: 400 })
  }
  for (const line of lines) {
    if (
      typeof line?.type !== 'string' ||
      !VALID_RED_LINE_TYPES.has(line.type) ||
      typeof line?.value !== 'string' ||
      line.value.length === 0
    ) {
      return NextResponse.json({ error: 'invalid_red_line_entry' }, { status: 400 })
    }
  }

  const seek = (seeking ?? []) as SeekingTag[]
  if (!Array.isArray(seek)) {
    return NextResponse.json({ error: 'invalid_seeking' }, { status: 400 })
  }
  for (const s of seek) {
    if (typeof s?.tag !== 'string' || typeof s?.weight !== 'number') {
      return NextResponse.json({ error: 'invalid_seeking_entry' }, { status: 400 })
    }
  }

  const supabase = await createClient()
  const { error } = await supabase.from('rosetta_constitution').upsert(
    {
      user_id: user.id,
      playlist_id,
      class: playlistClass,
      purpose: (purpose as string) ?? null,
      // ⚠ RedLine/SeekingTag'in index imzası yok; `jsonb` kolonu `Json` bekler.
      // Doğrulama YUKARIDA yapıldı — buradaki cast şekli değil yalnız tipi geçer.
      red_lines: lines as unknown as Json,
      seeking: seek as unknown as Json,
      dna_statement: (dna_statement as string) ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,playlist_id' },
  )

  if (error) {
    return NextResponse.json({ error: 'save_failed', detail: error.message }, { status: 500 })
  }

  return NextResponse.json({ ok: true })
}
