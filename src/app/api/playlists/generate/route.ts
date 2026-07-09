import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'
import { generateManualPlaylist } from '@/lib/playlists/generate'

// Manuel playlist üretimi (FAZ PLAYLIST): kullanıcı bir tarih aralığındaki en çok
// dinlediği N şarkıdan yeni playlist oluşturur. Senkron çalışır (kullanıcı bekler).

const DateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'YYYY-MM-DD bekleniyor')

const GenerateSchema = z.object({
  from: DateStr,
  to: DateStr,
  count: z.number().int().min(1).max(500),
  platforms: z.array(z.enum(['spotify', 'apple_music', 'yt_music'])).min(1),
  name: z.string().trim().min(1).max(120).optional(),
}).refine((d) => d.from <= d.to, { message: 'from, to tarihinden büyük olamaz', path: ['from'] })

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const parsed = GenerateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Geçersiz giriş', details: parsed.error.flatten() }, { status: 422 })
  }

  try {
    const result = await generateManualPlaylist(user.id, parsed.data)
    if (!result.ok && result.totalTracks === 0) {
      return NextResponse.json({ error: 'Bu aralıkta dinleme bulunamadı' }, { status: 404 })
    }
    return NextResponse.json({ result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Playlist oluşturulamadı'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
