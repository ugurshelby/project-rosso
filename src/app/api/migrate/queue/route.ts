import { NextResponse } from 'next/server'
import { z } from 'zod'
import { requireAuth } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'

/**
 * Kuyruk yönetimi (FAZ YT-2 UI).
 *
 * GET  → kullanıcının kuyruğu + kapasite + tahmini bitiş (get_migration_queue RPC)
 * PATCH → tek iş üzerinde eylem: iptal / ertele / sıra değiştir
 *
 * Güvenlik: RLS zaten kullanıcıyı kendi satırlarına kilitliyor. Yine de her
 * yazımda `user_id = auth.uid()` şartı konur (kuşak + kemer).
 */

export async function GET() {
  const user = await requireAuth()
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('get_migration_queue', {
    p_user_id: user.id,
  })

  if (error) {
    return NextResponse.json({ error: 'Kuyruk okunamadı' }, { status: 500 })
  }
  return NextResponse.json({ queue: data ?? [] })
}

const ActionSchema = z.object({
  queueId: z.string().uuid(),
  action: z.enum(['cancel', 'pause', 'resume', 'move']),
  // 'move' için hedef sıra (0 tabanlı). Diğer eylemlerde yok sayılır.
  position: z.number().int().min(0).optional(),
})

export async function PATCH(req: Request) {
  const user = await requireAuth()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 400 })
  }

  const parsed = ActionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Geçersiz istek' }, { status: 422 })
  }

  const { queueId, action, position } = parsed.data
  const supabase = await createClient()

  // İşin kullanıcıya ait olduğunu ve durumunu doğrula.
  const { data: job } = await supabase
    .from('migration_queue')
    .select('id, status')
    .eq('id', queueId)
    .eq('user_id', user.id) // RLS zaten kısıtlıyor; açıkça da şart koşuyoruz
    .maybeSingle()

  if (!job) {
    return NextResponse.json({ error: 'İş bulunamadı' }, { status: 404 })
  }

  // Bitmiş/iptal edilmiş işe dokunma.
  if (['completed', 'cancelled', 'failed'].includes(job.status)) {
    return NextResponse.json(
      { error: 'Bu iş tamamlanmış, değiştirilemez.' },
      { status: 409 },
    )
  }

  if (action === 'cancel') {
    await supabase
      .from('migration_queue')
      .update({ status: 'cancelled', updated_at: new Date().toISOString() })
      .eq('id', queueId)
      .eq('user_id', user.id)
    return NextResponse.json({ ok: true, status: 'cancelled' })
  }

  if (action === 'pause') {
    // Ertele: sırada bekler ama worker atlar. 'running' olsa bile duraklatılır.
    await supabase
      .from('migration_queue')
      .update({ status: 'paused', updated_at: new Date().toISOString() })
      .eq('id', queueId)
      .eq('user_id', user.id)
    return NextResponse.json({ ok: true, status: 'paused' })
  }

  if (action === 'resume') {
    await supabase
      .from('migration_queue')
      .update({ status: 'queued', updated_at: new Date().toISOString() })
      .eq('id', queueId)
      .eq('user_id', user.id)
    return NextResponse.json({ ok: true, status: 'queued' })
  }

  // action === 'move' — sıra değiştir (Efendim: "sırasını seçebileyim").
  if (position === undefined) {
    return NextResponse.json(
      { error: 'Sıra değiştirmek için pozisyon gerekli' },
      { status: 422 },
    )
  }
  await supabase
    .from('migration_queue')
    .update({ position, updated_at: new Date().toISOString() })
    .eq('id', queueId)
    .eq('user_id', user.id)
  return NextResponse.json({ ok: true, position })
}
