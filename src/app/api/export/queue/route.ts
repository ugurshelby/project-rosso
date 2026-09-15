import { NextResponse, type NextRequest } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { checkRateLimit, PAHALI_URETIM_LIMIT, rateLimitRetryAfterSeconds } from '@/lib/security/rate-limit'
import { isUuid } from '@/lib/security/route-params'
import { systemLog } from '@/lib/logging/system-logger'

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
  if (!user) return NextResponse.json({ error: 'You need to sign in.' }, { status: 401 })

  /*
   * 🔴 RATE LIMIT (2026-08-22 güvenlik taraması) — bu uç PAHALI:
   * Uzun süren bir dışa aktarma işi kuyruğa alıyor.
   *
   * Kimlik vardı ama sayı sınırı YOKTU. Kötü niyet gerekmiyor: döngüye
   * giren bir istemci ya da sabırsız çift tıklama dış API kotasını yakar.
   * Rosso bunu yaşadı — Spotify 6,4 saat ceza verdi.
   */
  const limit = checkRateLimit(`export-queue:${user.id}`, PAHALI_URETIM_LIMIT.limit, PAHALI_URETIM_LIMIT.windowMs)
  if (!limit.allowed) {
    return NextResponse.json(
      { error: 'You tried too often — wait a bit.' },
      { status: 429, headers: { 'Retry-After': String(rateLimitRetryAfterSeconds(limit.resetAt)) } },
    )
  }

  const body = await request.json().catch(() => null) as { jobId?: string } | null
  /*
   * ⚠ Yalnız VARLIK değil BİÇİM de doğrulanıyor (2026-08-22): `id`
   * kolonu `uuid` tipinde ve doğrulanmamış bir dize DB'ye gidip
   * gereksiz hata üretiyordu. Güvenlik açığı değildi (sorgu zaten
   * `user_id` ile sınırlı) ama sağlamlık meselesi — geçersiz girdi
   * sınırda durmalı, veritabanında değil.
   */
  if (!isUuid(body?.jobId)) return NextResponse.json({ error: 'Invalid jobId.' }, { status: 400 })

  const service = await createServiceClient()

  // Job bu kullanıcıya ait mi + path'i al
  const { data: job, error: fetchError } = await service
    .from('export_jobs')
    .select('id, file_path, user_id, status')
    .eq('id', body.jobId)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !job) return NextResponse.json({ error: 'Job not found.' }, { status: 404 })
  if (!job.file_path) return NextResponse.json({ error: 'Dosya yolu eksik.' }, { status: 400 })

  // status → queued: export cron bunu bulup işler (pgmq yok)
  await service.from('export_jobs').update({ status: 'queued' }).eq('id', job.id)

  // On-demand worker'ı uyandır (cron-system.md ADIM 2). Sıfır Maliyet
  // Mimarisi'nde 7/24 Railway worker'ı yok — GitHub Actions yalnız bu
  // repository_dispatch ile veya nadiren manuel workflow_dispatch ile
  // tetiklenir. Bu çağrı ZIP yükleme akışını ASLA bloke etmemeli: hata
  // sessizce loglanır, job kaydı ve status='queued' korunur (bir sonraki
  // manuel/otomatik tetiklemede iş yine işlenir).
  void wakeWorker(job.id)

  return NextResponse.json({ jobId: job.id }, { status: 202 })
}

/** GitHub repository_dispatch ile `ugurshelby/rosso-worker` workflow'unu tetikler. */
async function wakeWorker(jobId: string): Promise<void> {
  const pat = process.env.WORKER_GITHUB_PAT
  if (!pat) {
    void systemLog({
      operation: 'export_queue_wake_worker',
      severity: 'warn',
      errorCode: 'WORKER_GITHUB_PAT_MISSING',
      errorMessage: 'On-demand worker tetiklenemedi — WORKER_GITHUB_PAT tanımsız.',
      relatedId: jobId,
    })
    return
  }
  try {
    const res = await fetch('https://api.github.com/repos/ugurshelby/rosso-worker/dispatches', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${pat}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ event_type: 'process_new_export', client_payload: { job_id: jobId } }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      void systemLog({
        operation: 'export_queue_wake_worker',
        severity: 'warn',
        errorCode: `github_dispatch_${res.status}`,
        errorMessage: `repository_dispatch başarısız: HTTP ${res.status}`,
        relatedId: jobId,
      })
    }
  } catch (err) {
    void systemLog({
      operation: 'export_queue_wake_worker',
      severity: 'warn',
      errorCode: 'github_dispatch_network',
      errorMessage: err instanceof Error ? err.message : String(err),
      relatedId: jobId,
    })
  }
}
