'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { Upload, CheckCircle2, AlertTriangle, RotateCcw, FileArchive, Clock, XCircle, Trash2, CalendarRange, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MatrixLoader } from '@/components/export/matrix-loader'
import { useExportProgress } from '@/lib/export/use-export-progress'
import { useToast } from '@/components/ui/toast'
import { createClient } from '@/lib/supabase/client'
import type { ExportJobState } from '@/lib/export/use-export-progress'
import styles from './spotify-export.module.css'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return '—'
  return new Date(dateString).toLocaleDateString('tr-TR', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}

function formatPeriod(start: string | null | undefined, end: string | null | undefined): string {
  if (!start && !end) return ''
  if (start && end) {
    const s = new Date(start).toLocaleDateString('tr-TR', { year: 'numeric', month: 'short' })
    const e = new Date(end).toLocaleDateString('tr-TR', { year: 'numeric', month: 'short' })
    return s === e ? s : `${s} – ${e}`
  }
  if (end) return `… – ${formatDate(end)}`
  return `${formatDate(start)} – …`
}

// ── ZIP tipi etiketleri (FAZ EXPORT-V2, 2026-07-19) ──────────────────────────
// Worker'ın detect_zip_type çıktısı export_jobs.export_type'a yazılır; burada
// kullanıcı diline çevrilir. Eski job'larda alan NULL — etiket gösterilmez.
const EXPORT_TYPE_LABELS: Record<string, string> = {
  streaming_history: 'Dinleme Geçmişi',
  account_data: 'Hesap Verisi',
  technical_log: 'Teknik Log',
  mixed: 'Dinleme + Hesap Verisi',
}

function exportTypeLabel(t: string | null | undefined): string | null {
  return t ? EXPORT_TYPE_LABELS[t] ?? null : null
}

/** Yan-veri ZIP'lerinde sayılar şarkı değil kayıttır (beğeni/playlist olayı/sinyal). */
function eventUnit(t: string | null | undefined): string {
  return t === 'account_data' || t === 'technical_log' ? 'kayıt' : 'şarkı'
}

// ── Geçmiş Job Satırı ────────────────────────────────────────────────────────
function PastJobRow({
  job,
  onDelete,
}: {
  job: ExportJobState
  onDelete: (id: string) => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [countdown, setCountdown] = useState(5)
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => { if (timer) clearTimeout(timer) }
  }, [timer])

  useEffect(() => {
    if (!confirming || countdown <= 0) return
    const t = setTimeout(() => setCountdown(p => p - 1), 1000)
    return () => clearTimeout(t)
  }, [confirming, countdown])

  function startDelete() {
    setConfirming(true)
    setCountdown(5)
    const t = setTimeout(() => onDelete(job.id), 5000)
    setTimer(t)
  }

  function cancelDelete() {
    if (timer) clearTimeout(timer)
    setTimer(null)
    setConfirming(false)
    setCountdown(5)
  }

  const failed = job.status === 'failed'
  const period = formatPeriod(job.period_start, job.period_end)

  return (
    <div className={styles.pastJobRow}>
      <div className={styles.pastJobIcon}>
        {failed
          ? <XCircle size={16} style={{ color: 'var(--color-error)' }} aria-hidden />
          : <CheckCircle2 size={16} style={{ color: 'var(--color-success)' }} aria-hidden />
        }
      </div>
      <div className={styles.pastJobInfo}>
        <span className={styles.pastJobName}>
          {job.file_name?.replace('.zip', '') ?? 'Spotify geçmişi'}
        </span>
        <div className={styles.pastJobMeta}>
          {period && (
            <span className={styles.pastJobPeriod}>
              <CalendarRange size={10} aria-hidden />
              {period}
            </span>
          )}
          <span>{formatDate(job.completed_at ?? job.created_at)}</span>
          {exportTypeLabel(job.export_type) && (
            <span>{exportTypeLabel(job.export_type)}</span>
          )}
          {job.file_size && <span>{formatBytes(job.file_size)}</span>}
          {!failed && job.processed_events != null && (
            <span>{job.processed_events.toLocaleString('tr-TR')} {eventUnit(job.export_type)}</span>
          )}
          {failed && (
            <span style={{ color: 'var(--color-error)' }}>Başarısız</span>
          )}
        </div>
      </div>
      <div className={styles.pastJobActions}>
        {confirming ? (
          <>
            <span className={styles.pastJobCountdown}>{countdown}s</span>
            <button className={styles.pastJobUndoBtn} onClick={cancelDelete}>Geri al</button>
          </>
        ) : (
          <button className={styles.pastJobDeleteBtn} onClick={startDelete} aria-label="Sil">
            <Trash2 size={13} aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}

// ── Processing View ───────────────────────────────────────────────────────────
// İşleme süresi öngörülemez (Spotify lookup + büyük ZIP) — yanıltıcı yüzde yerine
// dürüst bir bekleme deneyimi: Matrix animasyonu + "analiz ediliyor" mesajı.
function ProcessingView({ job }: { job: ExportJobState | null }) {
  const period = formatPeriod(job?.period_start, job?.period_end)
  const queued = job?.status === 'queued'
  return (
    <div className={styles.statusBox}>
      <MatrixLoader />
      <div className={styles.processingInfo}>
        <span className={styles.processingHeadline}>
          {queued ? 'Sıraya alındı' : 'Verilerin analiz ediliyor'}
        </span>
        <span className={styles.processingMessage}>
          {queued
            ? 'Yüklemen alındı, işleme birazdan başlayacak.'
            : 'Bu işlem biraz sürebilir — tamamlandığında burada göreceksin. Sayfadan ayrılabilirsin.'}
        </span>
        {job?.file_name && (
          <span className={styles.processingFileName}>
            <FileArchive size={13} aria-hidden />
            {job.file_name.replace('.zip', '')}
          </span>
        )}
        {period && (
          <span className={styles.processingPeriod}>
            <CalendarRange size={12} aria-hidden />
            {period}
          </span>
        )}
      </div>
    </div>
  )
}

// ── Failed View ───────────────────────────────────────────────────────────────
function FailedView({
  job,
  onRetry,
  onDelete,
}: {
  job: ExportJobState
  onRetry: () => void
  onDelete: (id: string) => void
}) {
  const period = formatPeriod(job.period_start, job.period_end)

  const friendlyMessage = (() => {
    const msg = job.error_message ?? ''
    if (msg.includes('ConnectionTerminated') || msg.includes('RemoteProtocolError')) {
      return 'Spotify servisine bağlantı kesildi. Veriler kısmen kaydedildi — tekrar yükleyince kalan kısım işlenecek.'
    }
    if (msg.includes('403')) {
      return 'Spotify API erişim hatası (403). Lütfen tekrar yükle.'
    }
    if (msg.includes('429')) {
      return 'Spotify kota sınırına ulaşıldı. Birkaç dakika bekleyip tekrar yükle.'
    }
    return 'İşleme sırasında bir hata oluştu. Tekrar yüklersen kaldığı yerden devam eder.'
  })()

  return (
    <div className={styles.statusBox}>
      <AlertTriangle size={20} style={{ color: 'var(--color-error)' }} aria-hidden />

      <div className={styles.summaryCard}>
        <div className={styles.filePreviewRow}>
          <FileArchive size={18} className={styles.fileIcon} aria-hidden />
          <div className={styles.filePreviewInfo}>
            <span className={styles.filePreviewName}>
              {job.file_name?.replace('.zip', '') ?? 'Spotify geçmişi'}
            </span>
            <span className={styles.filePreviewMeta}>
              {period ? `${period} · ` : ''}Başarısız · {formatDate(job.created_at)}
              {job.file_size ? ` · ${formatBytes(job.file_size)}` : ''}
            </span>
          </div>
        </div>

        <p style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
          {friendlyMessage}
        </p>

        {job.processed_events != null && job.processed_events > 0 && (
          <p style={{ fontSize: '0.75rem', color: 'var(--color-text-tertiary)', fontFamily: 'var(--font-geist-mono)', marginTop: 0 }}>
            {job.processed_events.toLocaleString('tr-TR')} dinleme kaydı işlendi, geri kalanlar için tekrar yükle
          </p>
        )}

        <div className={styles.summaryActions}>
          <Button variant="primary" onClick={onRetry}>
            <RotateCcw size={14} aria-hidden />
            Tekrar yükle
          </Button>
          <Button variant="danger" onClick={() => onDelete(job.id)}>
            Sil
          </Button>
        </div>
      </div>
    </div>
  )
}

// ── Completed Summary View ────────────────────────────────────────────────────
function CompletedView({
  job,
  onNewUpload,
  onDelete,
}: {
  job: ExportJobState
  onNewUpload: () => void
  onDelete: (id: string) => void
}) {
  const [deleting, setDeleting] = useState(false)
  const [countdown, setCountdown] = useState(5)
  const [timer, setTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => { if (timer) clearTimeout(timer) }
  }, [timer])

  useEffect(() => {
    if (!deleting || countdown <= 0) return
    const t = setTimeout(() => setCountdown(p => p - 1), 1000)
    return () => clearTimeout(t)
  }, [deleting, countdown])

  const period = formatPeriod(job.period_start, job.period_end)

  function handleDeleteRequest() {
    setDeleting(true)
    setCountdown(5)
    const t = setTimeout(() => onDelete(job.id), 5000)
    setTimer(t)
  }

  function handleUndo() {
    if (timer) clearTimeout(timer)
    setTimer(null)
    setDeleting(false)
    setCountdown(5)
  }

  return (
    <div className={styles.statusBox}>
      <CheckCircle2 size={20} className={styles.doneIcon} aria-hidden />

      <div className={styles.summaryCard}>
        {/* Signal 4 — upload preview */}
        <div className={styles.filePreviewRow}>
          <FileArchive size={18} className={styles.fileIcon} aria-hidden />
          <div className={styles.filePreviewInfo}>
            <span className={styles.filePreviewName}>
              {job.file_name?.replace('.zip', '') ?? 'Spotify geçmişi'}
            </span>
            <span className={styles.filePreviewMeta}>
              {exportTypeLabel(job.export_type) ?? 'ZIP'} · Tamamlandı {formatDate(job.completed_at)}
              {job.file_size ? ` · ${formatBytes(job.file_size)}` : ''}
            </span>
          </div>
        </div>

        {/* Dönem bilgisi */}
        {period && (
          <div className={styles.periodBadge}>
            <CalendarRange size={13} aria-hidden />
            <span>{period}</span>
          </div>
        )}

        {/* Genre arka planda zenginleşiyor — kullanıcı recap'i şimdi görebilir */}
        {job.genre_pending && (
          <div
            className={styles.periodBadge}
            role="status"
            style={{ gap: 8 }}
          >
            <Sparkles size={13} aria-hidden />
            <span>Hazır! Tür bilgileri arka planda zenginleşiyor.</span>
          </div>
        )}

        <div className={styles.summaryGrid}>
          <div className={styles.summaryGridItem}>
            <div className={styles.summaryTitle}>İşlenen</div>
            <div className={styles.summaryValue}>
              {(job.processed_events ?? 0).toLocaleString('tr-TR')}
            </div>
            <div className={styles.summaryMeta}>{eventUnit(job.export_type)}</div>
          </div>
          <div className={styles.summaryGridItem}>
            <div className={styles.summaryTitle}>Eşleşti</div>
            <div className={styles.summaryValue}>
              {(job.matched_events ?? 0).toLocaleString('tr-TR')}
            </div>
            <div className={styles.summaryMeta}>{eventUnit(job.export_type)}</div>
          </div>
          {(job.skipped_events ?? 0) > 0 && (
            <div className={styles.summaryGridItem}>
              <div className={styles.summaryTitle}>Atlandı</div>
              <div className={styles.summaryValue}>
                {(job.skipped_events ?? 0).toLocaleString('tr-TR')}
              </div>
              <div className={styles.summaryMeta}>{eventUnit(job.export_type)}</div>
            </div>
          )}
          {(job.error_count ?? 0) > 0 && (
            <div className={styles.summaryGridItem}>
              <div className={styles.summaryTitle}>Hata</div>
              <div className={styles.summaryValue} style={{ color: 'var(--color-error)' }}>
                {(job.error_count ?? 0).toLocaleString('tr-TR')}
              </div>
              <div className={styles.summaryMeta}>event</div>
            </div>
          )}
        </div>

        <div className={styles.summaryActions}>
          <Button variant="secondary" onClick={onNewUpload}>
            Yeni dosya yükle
          </Button>
          <Button variant="danger" onClick={handleDeleteRequest} disabled={deleting}>
            Verileri sil
          </Button>
        </div>
      </div>

      {deleting && (
        <div className={styles.undoBanner}>
          <span className={styles.undoBannerText}>
            Veriler {countdown} saniye içinde silinecek
          </span>
          <button className={styles.undoButton} onClick={handleUndo} aria-label="İptal et">
            Geri Al
          </button>
        </div>
      )}
    </div>
  )
}

// ── Ana Bileşen ───────────────────────────────────────────────────────────────
export function SpotifyExport() {
  // Tüm export_jobs kullanıcı bazında
  const [allJobs, setAllJobs] = useState<ExportJobState[] | null>(null)
  const [loadingJobs, setLoadingJobs] = useState(true)

  // Aktif (queued/processing) job ID — Realtime takibi için
  const [activeJobId, setActiveJobId] = useState<string | null>(null)

  // Yeni yükleme başlatıldığında geçici olarak takip edilen job
  const [newJobId, setNewJobId] = useState<string | null>(null)

  const [error, setError] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadSpeed, setUploadSpeed] = useState<number | null>(null)
  const [uploadStartedAt, setUploadStartedAt] = useState<number | null>(null)
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [draggedFileName, setDraggedFileName] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  // İzlenen job ID: yeni yükleme öncelikli, yoksa DB'deki aktif
  const watchJobId = newJobId ?? activeJobId
  const liveJob = useExportProgress(watchJobId)

  // Sayfa açılınca DB'den tüm export_jobs'ları çek
  useEffect(() => {
    async function loadJobs() {
      const supabase = createClient()
      const { data } = await supabase
        .from('export_jobs')
        .select('id, status, genre_pending, export_type, total_events, processed_events, matched_events, skipped_events, error_count, error_message, file_name, file_size, completed_at, created_at, period_start, period_end')
        .order('created_at', { ascending: false })
        .limit(20)

      if (data) {
        setAllJobs(data as ExportJobState[])
        // Aktif (queued/processing) veya en son failed job'u izle
        const jobs = data as ExportJobState[]
        const hasCompleted = jobs.some(j => j.status === 'completed')
        // Başarılı bir job varsa failed'ı aktif gösterme — geçmişe düş
        const active = jobs.find(
          j => j.status === 'queued' || j.status === 'processing' || (!hasCompleted && j.status === 'failed')
        )
        if (active) setActiveJobId(active.id)
      }
      setLoadingJobs(false)
    }
    void loadJobs()
  }, [])

  // liveJob değiştiğinde allJobs listesini güncelle
  useEffect(() => {
    if (!liveJob) return
    const id = requestAnimationFrame(() => {
      setAllJobs(prev => {
        if (!prev) return [liveJob]
        const idx = prev.findIndex(j => j.id === liveJob.id)
        if (idx === -1) return [liveJob, ...prev]
        const next = [...prev]
        next[idx] = liveJob
        return next
      })
      if (liveJob.status === 'completed') {
        setActiveJobId(null)
        setNewJobId(null)
      }
    })
    return () => cancelAnimationFrame(id)
  }, [liveJob])

  // İki aşamalı upload: Vercel 4.5MB body limitini bypass etmek için
  // browser ZIP'i Supabase Storage'a direkt yükler (signed URL üzerinden).
  // Faz 1: /api/export/upload → jobId + signedUrl
  // Faz 2: XHR ile ZIP → signedUrl (Vercel'den geçmez)
  // Faz 3: /api/export/queue → worker'a mesaj
  const uploadWithProgress = useCallback(async (file: File): Promise<{ jobId: string }> => {
    // Faz 1 — job kaydı + signed URL al
    const initRes = await fetch('/api/export/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fileName: file.name, fileSize: file.size, fileType: file.type }),
    })
    if (!initRes.ok) {
      const d = await initRes.json().catch(() => ({})) as { error?: string }
      throw new Error(d.error ?? 'Yükleme başlatılamadı.')
    }
    const { jobId, signedUrl, path, token } = await initRes.json() as { jobId: string; signedUrl: string; path: string; token: string }

    // Faz 2 — ZIP'i Storage'a Supabase SDK ile yükle (signed token üzerinden)
    // XHR yerine SDK: signed URL endpoint'inin doğru path formatını SDK biliyor.
    // Progress: SDK upload sırasında simüle et (0→50 upload, 50→100 işleme hazırlığı).
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => prev < 85 ? prev + 2 : prev)
    }, 300)
    try {
      const supabase = createClient()
      const { error: uploadError } = await supabase.storage
        .from('spotify-exports')
        .uploadToSignedUrl(path, token, file, { contentType: 'application/zip', upsert: true })
      if (uploadError) throw new Error(`Storage yükleme hatası — ${uploadError.message}`)
    } finally {
      clearInterval(progressInterval)
    }
    setUploadProgress(95)

    // Faz 3 — Worker kuyruğuna ekle
    const queueRes = await fetch('/api/export/queue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    })
    if (!queueRes.ok) {
      const d = await queueRes.json().catch(() => ({})) as { error?: string }
      throw new Error(d.error ?? 'İşleme kuyruğa alınamadı.')
    }

    return { jobId }
  }, [])

  const handleFile = useCallback(async (file: File) => {
    setError(null)
    setUploading(true)
    setUploadProgress(0)
    setUploadSpeed(null)
    setUploadStartedAt(Date.now())
    setPendingFile(file)
    try {
      const data = await uploadWithProgress(file)
      setNewJobId(data.jobId)
      setPendingFile(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yükleme başarısız — tekrar dene.')
    } finally {
      setUploading(false)
      setUploadStartedAt(null)
    }
  }, [uploadWithProgress])

  function handleRetry() {
    if (!pendingFile) return
    void handleFile(pendingFile)
  }

  async function handleDelete(jobId: string) {
    const res = await fetch('/api/export/delete', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    })
    if (res.ok) {
      toast('success', 'Veriler silindi.')
      setAllJobs(prev => prev?.filter(j => j.id !== jobId) ?? null)
      if (watchJobId === jobId) {
        setNewJobId(null)
        setActiveJobId(null)
      }
    } else {
      toast('error', 'Silerken hata oluştu.')
    }
  }

  function handleNewUpload() {
    setNewJobId(null)
    setActiveJobId(null)
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(true)
    const item = e.dataTransfer.items?.[0]
    if (item?.kind === 'file') {
      setDraggedFileName(e.dataTransfer.files?.[0]?.name ?? null)
    }
  }

  function onDragLeave() {
    setDragOver(false)
    setDraggedFileName(null)
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    setDraggedFileName(null)
    const file = e.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  // Geçmiş: completed veya failed olan ve aktif izlenenin dışındaki job'lar
  const pastJobs = (allJobs ?? []).filter(
    j => (j.status === 'completed' || j.status === 'failed') && j.id !== watchJobId
  )

  // ── Render ────────────────────────────────────────────────────────────────

  // Upload devam ediyor
  if (uploading && pendingFile) {
    const loaded = (uploadProgress / 100) * pendingFile.size
    const remaining = uploadSpeed && uploadSpeed > 0
      ? Math.ceil((pendingFile.size - loaded) / uploadSpeed)
      : null

    return (
      <div>
        <div className={styles.uploadingBox}>
          <div className={styles.uploadingHeader}>
            <FileArchive size={16} className={styles.fileIcon} aria-hidden />
            <span className={styles.uploadingFileName}>{pendingFile.name}</span>
            <span className={styles.uploadingSize}>{formatBytes(pendingFile.size)}</span>
          </div>
          <div className={styles.progressBarTrack} role="progressbar" aria-valuenow={uploadProgress} aria-valuemin={0} aria-valuemax={100}>
            <div className={styles.progressBarFill} style={{ width: `${uploadProgress}%` }} />
          </div>
          <div className={styles.uploadingMeta}>
            <span className={styles.uploadingPercent}>{uploadProgress}%</span>
            <div className={styles.uploadingStats}>
              {uploadSpeed !== null && <span>{formatBytes(Math.round(uploadSpeed))}/s</span>}
              {remaining !== null && remaining > 0 && <span>{remaining}s kaldı</span>}
              {uploadProgress === 100 && <span>Sunucuda işleniyor…</span>}
            </div>
          </div>
        </div>
        {pastJobs.length > 0 && <PastJobList jobs={pastJobs} onDelete={handleDelete} />}
      </div>
    )
  }

  // Aktif job işleniyor (queued/processing)
  if (watchJobId && liveJob && (liveJob.status === 'queued' || liveJob.status === 'processing')) {
    return (
      <div>
        <ProcessingView job={liveJob} />
        {pastJobs.length > 0 && <PastJobList jobs={pastJobs} onDelete={handleDelete} />}
      </div>
    )
  }

  // Aktif job tamamlandı
  if (watchJobId && liveJob && liveJob.status === 'completed') {
    return (
      <div>
        <CompletedView job={liveJob} onNewUpload={handleNewUpload} onDelete={handleDelete} />
        {pastJobs.length > 0 && <PastJobList jobs={pastJobs} onDelete={handleDelete} />}
      </div>
    )
  }

  // Aktif job başarısız
  if (watchJobId && liveJob && liveJob.status === 'failed') {
    return (
      <div>
        <FailedView job={liveJob} onRetry={handleNewUpload} onDelete={handleDelete} />
        {pastJobs.length > 0 && <PastJobList jobs={pastJobs} onDelete={handleDelete} />}
      </div>
    )
  }

  // Sayfa ilk açılışta yükleniyor
  if (loadingJobs) {
    return (
      <div className={styles.statusBox}>
        <Clock size={20} style={{ color: 'var(--color-text-tertiary)' }} aria-hidden />
        <p className={styles.processing}>Yükleme geçmişi alınıyor…</p>
      </div>
    )
  }

  // Drop zone (hiç aktif job yok)
  return (
    <div>
      <div
        className={dragOver ? styles.dropzoneActive : styles.dropzone}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click() }}
        aria-label="Spotify export ZIP yükle (dinleme geçmişi, hesap verisi veya teknik log)"
      >
        <Upload size={32} strokeWidth={1.5} className={styles.dropIcon} aria-hidden />

        {dragOver && draggedFileName ? (
          <>
            <p className={styles.dropTextActive}>Bırak, yüklemeye başlayalım</p>
            <div className={styles.dragPreview}>
              <FileArchive size={14} aria-hidden />
              <span>{draggedFileName}</span>
            </div>
          </>
        ) : (
          <>
            <p className={styles.dropText}>Spotify ZIP&apos;ini buraya bırak</p>
            <p className={styles.dropHint}>
              Dinleme geçmişi, hesap verisi (Account Data) veya teknik log — tip
              otomatik algılanır · veya tıklayıp seç · max 500 MB
            </p>
          </>
        )}

        <input
          ref={inputRef}
          type="file"
          accept=".zip"
          className={styles.hiddenInput}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />
      </div>

      {error && (
        <div className={styles.errorBox} role="alert">
          <div className={styles.errorContent}>
            <AlertTriangle size={14} aria-hidden />
            <span>{error}</span>
            {pendingFile && <span className={styles.errorFile}>{pendingFile.name}</span>}
          </div>
          {pendingFile && (
            <button className={styles.retryButton} onClick={handleRetry}>
              <RotateCcw size={13} aria-hidden />
              Tekrar dene
            </button>
          )}
        </div>
      )}

      {pastJobs.length > 0 && <PastJobList jobs={pastJobs} onDelete={handleDelete} />}
    </div>
  )
}

function PastJobList({
  jobs,
  onDelete,
}: {
  jobs: ExportJobState[]
  onDelete: (id: string) => void
}) {
  return (
    <div className={styles.pastJobsSection}>
      <p className={styles.pastJobsTitle}>Geçmiş Yüklemeler</p>
      {jobs.map(j => (
        <PastJobRow key={j.id} job={j} onDelete={onDelete} />
      ))}
    </div>
  )
}
