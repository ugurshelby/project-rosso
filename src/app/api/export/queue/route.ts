import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { systemLog } from '@/lib/logging/system-logger'

export const dynamic = 'force-dynamic'

/**
 * Export queue — Phase 2: Storage upload tamamlandı, pgmq'ya mesaj at.
 * Browser signed URL ile direkt Storage'a yükleyince bu endpoint'i çağırır.
 *
 * POST { jobId } → export_jobs status: queued → pgmq mesajı → worker işler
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

  // status → queued
  await service.from('export_jobs').update({ status: 'queued' }).eq('id', job.id)

  // pgmq'ya mesaj at
  const { error: queueError } = await service.rpc('export_queue_send', {
    payload: { jobId: job.id, userId: user.id, path: job.file_path },
  })

  if (queueError) {
    void systemLog({ userId: user.id, operation: 'export_queue_send', severity: 'critical', errorCode: 'EXPORT_QUEUE_SEND_FAILED', errorMessage: queueError.message, relatedId: job.id })
    await service.from('export_jobs').update({ status: 'failed', error_message: queueError.message || 'Kuyruğa alınamadı.' }).eq('id', job.id)
    return NextResponse.json({ error: 'İşleme kuyruğa alınamadı, tekrar dene.' }, { status: 500 })
  }

  return NextResponse.json({ jobId: job.id }, { status: 202 })
}
