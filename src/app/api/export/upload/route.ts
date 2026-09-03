import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { validateUpload } from '@/lib/export/validate-upload'
import { systemLog } from '@/lib/logging/system-logger'

export const dynamic = 'force-dynamic'

/**
 * Spotify export ZIP upload — Phase 1: job kaydı + signed upload URL üret.
 * Dosya bu route'dan GEÇMİYOR — browser Supabase Storage'a direkt yükler (Vercel 4.5MB limitini bypass eder).
 *
 * Akış:
 *   POST {fileName, fileSize, fileType} → export_jobs kaydı → createSignedUploadUrl → {jobId, signedUrl, path, token}
 *   Browser → fetch(signedUrl, ZIP) → Storage
 *   POST /api/export/queue {jobId} → status=queued → export cron işler
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'You need to sign in.' }, { status: 401 })

  const body = await request.json().catch(() => null) as { fileName?: string; fileSize?: number; fileType?: string } | null
  if (!body?.fileName) return NextResponse.json({ error: 'Dosya bilgisi eksik.' }, { status: 400 })

  const check = validateUpload({ name: body.fileName, type: body.fileType ?? '', size: body.fileSize ?? 0 })
  if (!check.ok) return NextResponse.json({ error: check.error }, { status: check.status })

  // export_jobs kaydı aç (queued — worker file_path dolmadan işlemez, idempotency guard var)
  const { data: job, error: jobError } = await supabase
    .from('export_jobs')
    .insert({
      user_id: user.id,
      status: 'queued',
      file_name: body.fileName,
      file_size: body.fileSize ?? 0,
    })
    .select('id')
    .single()

  if (jobError || !job) {
    void systemLog({ userId: user.id, operation: 'export_upload', severity: 'error', errorCode: 'EXPORT_JOB_INSERT_FAILED', errorMessage: jobError?.message })
    return NextResponse.json({ error: 'Job record couldn’t be created.' }, { status: 500 })
  }

  const service = await createServiceClient()
  const path = `${user.id}/${job.id}.zip`

  // file_path kaydet
  await service.from('export_jobs').update({ file_path: path }).eq('id', job.id)

  // Signed upload URL üret (2 saat geçerli)
  const { data: signed, error: signError } = await service.storage
    .from('spotify-exports')
    .createSignedUploadUrl(path)

  if (signError || !signed) {
    await service.from('export_jobs').update({ status: 'failed', error_message: 'Signed URL üretilemedi.' }).eq('id', job.id)
    return NextResponse.json({ error: 'Upload couldn’t start.' }, { status: 500 })
  }

  return NextResponse.json({ jobId: job.id, signedUrl: signed.signedUrl, path, token: signed.token }, { status: 200 })
}
