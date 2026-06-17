import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { validateUpload } from '@/lib/export/validate-upload'
import { systemLog } from '@/lib/logging/system-logger'

/**
 * Spotify export ZIP upload — yalnızca kuyruğa alır, işlemez.
 * İşleme Python worker'da olur (Deno/Edge 500MB ZIP'i kaldıramaz).
 *
 * Akış: auth → doğrula → Storage'a yaz → export_jobs kaydı → file_path güncelle → pgmq'ya mesaj → jobId.
 */
export async function POST(request: NextRequest) {
  // 1. Auth (Kullanıcı bağlamı)
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  
  if (!user) {
    return NextResponse.json({ error: 'Giriş yapmalısın.' }, { status: 401 })
  }

  // 2. Dosyayı al + doğrula
  const form = await request.formData().catch(() => null)
  const file = form?.get('file')
  
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 400 })
  }
  
  const check = validateUpload({ name: file.name, type: file.type, size: file.size })
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status })
  }

  // 3. export_jobs kaydı aç
  const { data: job, error: jobError } = await supabase
    .from('export_jobs')
    .insert({
      user_id: user.id,
      status: 'queued',
      file_name: file.name,
      file_size: file.size,
    })
    .select('id')
    .single()
    
  if (jobError || !job) {
    console.error("[DB INSERT ERROR]:", jobError)
    void systemLog({
      userId: user.id,
      operation: 'export_upload',
      severity: 'error',
      errorCode: 'EXPORT_JOB_INSERT_FAILED',
      errorMessage: jobError?.message,
    })
    return NextResponse.json({ error: 'İş kaydı oluşturulamadı.' }, { status: 500 })
  }

  // Service client'ı oluştur (Bundan sonraki DB Update ve RPC işlemleri RLS bypass için Service Role ile yapılacak)
  const service = await createServiceClient()

  // 4. Storage'a yaz: {user_id}/{jobId}.zip
  const path = `${user.id}/${job.id}.zip`
  const { error: uploadError } = await supabase.storage
    .from('spotify-exports')
    .upload(path, file, { contentType: 'application/zip', upsert: true })
    
  if (uploadError) {
    console.error("[STORAGE UPLOAD ERROR]:", uploadError)
    void systemLog({
      userId: user.id,
      operation: 'export_upload',
      severity: 'error',
      errorCode: 'EXPORT_UPLOAD_FAILED',
      errorMessage: uploadError.message,
      relatedId: job.id,
    })
    await service.from('export_jobs').update({
      status: 'failed',
      error_message: 'Yükleme başarısız.',
    }).eq('id', job.id)
    return NextResponse.json({ error: 'Dosya yüklenemedi.' }, { status: 500 })
  }

  // 5. file_path'i güncelle ve hatayı yakala
  const { error: pathError } = await service
    .from('export_jobs')
    .update({ file_path: path })
    .eq('id', job.id)

  if (pathError) {
    console.error("[DB UPDATE ERROR]:", pathError)
    await service.from('export_jobs').update({
      status: 'failed',
      error_message: 'Dosya yolu güncellenemedi.',
    }).eq('id', job.id)
    return NextResponse.json({ error: 'Kayıt güncellenemedi.' }, { status: 500 })
  }

  // 6. pgmq'ya iş bırak (Queue Wrapper)
  const { error: queueError } = await service.rpc('export_queue_send', {
    payload: { jobId: job.id, userId: user.id, path },
  })
  
  if (queueError) {
    console.error("[RPC QUEUE ERROR]:", queueError)
    void systemLog({
      userId: user.id,
      operation: 'export_queue_send',
      severity: 'critical',
      errorCode: 'EXPORT_QUEUE_SEND_FAILED',
      errorMessage: queueError.message,
      relatedId: job.id,
    })
    await service.from('export_jobs').update({
      status: 'failed',
      error_message: queueError.message || 'Kuyruğa alınamadı.',
    }).eq('id', job.id)
    
    return NextResponse.json(
      { error: 'İşleme kuyruğa alınamadı, tekrar dene.' },
      { status: 500 }
    )
  }

  // 7. Başarılı yanıt
  return NextResponse.json({ jobId: job.id }, { status: 202 })
}