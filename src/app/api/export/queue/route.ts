import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

/**
 * Export queue — Storage upload tamamlandı, job'u işleme sırasına al.
 *
 * Cron-tabanlı worker (spec 2026-06-29): pgmq kaldırıldı. `export_jobs.status`
 * sütununun kendisi kuyruk işlevi görür — worker'ın export cron'u
 * `status='queued'` job'ları bulup işler. Burada sadece status'u queued yapmak yeterli.
 *
 * POST { jobId } → export_jobs status: queued → export cron işler
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Giriş yapmalısın.' }, { status: 401 })

  const body = await request.json().catch(() => null) as { jobId?: string } | null
  if (!body?.jobId) return NextResponse.json({ error: 'jobId gerekli.' }, { status: 400 })

  const service = await createServiceClient()

  // Job bu kullanıcıya ait mi + path'i al
  const { data: job, error: fetchError } = await service
    .from('export_jobs')
    .select('id, file_path, user_id, status')
    .eq('id', body.jobId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !job) return NextResponse.json({ error: 'Job bulunamadı.' }, { status: 404 })
  if (!job.file_path) return NextResponse.json({ error: 'Dosya yolu eksik.' }, { status: 400 })

  // status → queued: export cron bunu bulup işler (pgmq yok)
  await service.from('export_jobs').update({ status: 'queued' }).eq('id', job.id)

  return NextResponse.json({ jobId: job.id }, { status: 202 })
}
