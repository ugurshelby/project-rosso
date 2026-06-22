'use client'

import { useRef, useState, useEffect, useCallback } from 'react'
import { Upload, CheckCircle2, AlertTriangle, RotateCcw, FileArchive } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProgressRing } from '@/components/export/progress-ring'
import { useExportProgress, progressPercent } from '@/lib/export/use-export-progress'
import { useToast } from '@/components/ui/toast'
import styles from './spotify-export.module.css'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Bilinmiyor'
  return new Date(dateString).toLocaleDateString('tr-TR', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}

export function SpotifyExport() {
  const [jobId, setJobId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Signal 2 — upload progress state
  const [uploadProgress, setUploadProgress] = useState(0)      // 0-100
  const [uploadSpeed, setUploadSpeed] = useState<number | null>(null)  // bytes/sec
  const [uploadStartedAt, setUploadStartedAt] = useState<number | null>(null)

  // Signal 3 — keep file in memory for retry
  const [pendingFile, setPendingFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)

  // Signal 1 — drag feedback with filename preview
  const [dragOver, setDragOver] = useState(false)
  const [draggedFileName, setDraggedFileName] = useState<string | null>(null)

  // Delete / undo
  const [deleteTimer, setDeleteTimer] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteCountdown, setDeleteCountdown] = useState(5)

  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()
  const job = useExportProgress(jobId)
  const percent = progressPercent(job)
  const completed = job?.status === 'completed'

  useEffect(() => {
    return () => { if (deleteTimer) clearTimeout(deleteTimer) }
  }, [deleteTimer])

  useEffect(() => {
    if (!deleting || deleteCountdown <= 0) return
    const t = setTimeout(() => setDeleteCountdown(p => p - 1), 1000)
    return () => clearTimeout(t)
  }, [deleting, deleteCountdown])

  // Signal 2 — XHR upload with real progress + speed
  const uploadWithProgress = useCallback((file: File): Promise<{ jobId: string }> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      const form = new FormData()
      form.append('file', file)

      let lastLoaded = 0
      let lastTime = Date.now()

      xhr.upload.addEventListener('progress', (e) => {
        if (!e.lengthComputable) return
        const now = Date.now()
        const dt = (now - lastTime) / 1000
        if (dt > 0.2) {
          const speed = (e.loaded - lastLoaded) / dt
          setUploadSpeed(speed)
          lastLoaded = e.loaded
          lastTime = now
        }
        setUploadProgress(Math.round((e.loaded / e.total) * 100))
      })

      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try { resolve(JSON.parse(xhr.responseText)) }
          catch { reject(new Error('Sunucu yanıtı okunamadı.')) }
        } else {
          try {
            const data = JSON.parse(xhr.responseText)
            reject(new Error(data.error ?? 'Yükleme başarısız — tekrar dene.'))
          } catch { reject(new Error('Yükleme başarısız — tekrar dene.')) }
        }
      })
      xhr.addEventListener('error', () => reject(new Error('Bağlantı kurulamadı — tekrar dene.')))
      xhr.addEventListener('abort', () => reject(new Error('Yükleme iptal edildi.')))

      xhr.open('POST', '/api/export/upload')
      xhr.send(form)
    })
  }, [])

  const handleFile = useCallback(async (file: File) => {
    setError(null)
    setUploading(true)
    setUploadProgress(0)
    setUploadSpeed(null)
    setUploadStartedAt(Date.now())
    setPendingFile(file)  // Signal 3 — keep in memory
    try {
      const data = await uploadWithProgress(file)
      setJobId(data.jobId)
      setPendingFile(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Yükleme başarısız — tekrar dene.')
      // Signal 3 — don't clear pendingFile, allow retry
    } finally {
      setUploading(false)
      setUploadStartedAt(null)
    }
  }, [uploadWithProgress])

  // Signal 3 — one-tap retry
  function handleRetry() {
    if (!pendingFile) return
    void handleFile(pendingFile)
  }

  function handleDeleteRequest() {
    if (!jobId) return
    setDeleting(true)
    setDeleteCountdown(5)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/export/delete', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jobId }),
        })
        if (res.ok) {
          toast('success', 'Veriler silindi.')
          setJobId(null)
          setDeleting(false)
          setDeleteTimer(null)
        } else {
          toast('error', 'Verileri silerken hata oluştu.')
          setDeleting(false)
          setDeleteTimer(null)
        }
      } catch {
        toast('error', 'Verileri silerken hata oluştu.')
        setDeleting(false)
        setDeleteTimer(null)
      }
    }, 5000)
    setDeleteTimer(timer)
  }

  function handleUndoDelete() {
    if (deleteTimer) clearTimeout(deleteTimer)
    setDeleteTimer(null)
    setDeleting(false)
    setDeleteCountdown(5)
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(true)
    // Signal 1 — show dragged filename
    const item = e.dataTransfer.items?.[0]
    if (item?.kind === 'file') {
      const name = e.dataTransfer.files?.[0]?.name ?? null
      setDraggedFileName(name)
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

  // ── Upload in progress (Signal 2) ─────────────────────────────────────────
  if (uploading && pendingFile) {
    const elapsed = uploadStartedAt ? (Date.now() - uploadStartedAt) / 1000 : 0
    const loaded = (uploadProgress / 100) * pendingFile.size
    const remaining = uploadSpeed && uploadSpeed > 0
      ? Math.ceil((pendingFile.size - loaded) / uploadSpeed)
      : null

    return (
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
            {uploadSpeed !== null && (
              <span>{formatBytes(Math.round(uploadSpeed))}/s</span>
            )}
            {remaining !== null && remaining > 0 && (
              <span>{remaining}s kaldı</span>
            )}
            {elapsed > 0 && uploadProgress === 100 && (
              <span>Sunucuda işleniyor…</span>
            )}
          </div>
        </div>
      </div>
    )
  }

  // ── Processing / completed (job alındı) ───────────────────────────────────
  if (jobId) {
    return (
      <div className={styles.statusBox}>
        <ProgressRing
          percent={percent}
          caption={
            job?.total_events
              ? `${(job.processed_events ?? 0).toLocaleString('tr')} / ${(job.total_events ?? 0).toLocaleString('tr')} event`
              : 'Hazırlanıyor…'
          }
        />
        {completed ? (
          <div className={styles.done}>
            <CheckCircle2 size={20} className={styles.doneIcon} aria-hidden />

            {/* Signal 4 — upload preview with file info */}
            <div className={styles.summaryCard}>
              <div className={styles.filePreviewRow}>
                <FileArchive size={18} className={styles.fileIcon} aria-hidden />
                <div className={styles.filePreviewInfo}>
                  <span className={styles.filePreviewName}>
                    {job?.file_name?.replace('.zip', '') ?? 'Spotify Export'}
                  </span>
                  <span className={styles.filePreviewMeta}>
                    ZIP · Tamamlandı {formatDate(job?.completed_at)}
                  </span>
                </div>
              </div>

              <div className={styles.summaryGrid}>
                <div className={styles.summaryGridItem}>
                  <div className={styles.summaryTitle}>İşlenen</div>
                  <div className={styles.summaryValue}>
                    {(job?.processed_events ?? 0).toLocaleString('tr')}
                  </div>
                  <div className={styles.summaryMeta}>şarkı</div>
                </div>
                <div className={styles.summaryGridItem}>
                  <div className={styles.summaryTitle}>Eşleşti</div>
                  <div className={styles.summaryValue}>
                    {(job?.matched_events ?? 0).toLocaleString('tr')}
                  </div>
                  <div className={styles.summaryMeta}>şarkı</div>
                </div>
                {(job?.skipped_events ?? 0) > 0 && (
                  <div className={styles.summaryGridItem}>
                    <div className={styles.summaryTitle}>Atlandı</div>
                    <div className={styles.summaryValue}>
                      {(job.skipped_events ?? 0).toLocaleString('tr')}
                    </div>
                    <div className={styles.summaryMeta}>şarkı</div>
                  </div>
                )}
                {(job?.error_count ?? 0) > 0 && (
                  <div className={styles.summaryGridItem}>
                    <div className={styles.summaryTitle}>Hata</div>
                    <div className={styles.summaryValue} style={{ color: 'var(--color-error)' }}>
                      {(job.error_count ?? 0).toLocaleString('tr')}
                    </div>
                    <div className={styles.summaryMeta}>event</div>
                  </div>
                )}
              </div>

              <div className={styles.summaryActions}>
                <Button variant="secondary" onClick={() => setJobId(null)}>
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
                  Veriler {deleteCountdown} saniye içinde silinecek
                </span>
                <button className={styles.undoButton} onClick={handleUndoDelete} aria-label="Silme işlemini iptal et">
                  Geri Al
                </button>
              </div>
            )}
          </div>
        ) : (
          <p className={styles.processing}>Dinleme geçmişin işleniyor…</p>
        )}
      </div>
    )
  }

  // ── Drop zone (Signal 1 + Signal 3) ──────────────────────────────────────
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
        aria-label="Spotify export ZIP yükle"
      >
        <Upload size={32} strokeWidth={1.5} className={styles.dropIcon} aria-hidden />

        {/* Signal 1 — drag feedback: dosya adı önizlemesi */}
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
            <p className={styles.dropText}>Spotify export ZIP&apos;ini buraya bırak</p>
            <p className={styles.dropHint}>veya tıklayıp seç · max 500 MB</p>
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

      {/* Signal 3 — inline retry on error */}
      {error && (
        <div className={styles.errorBox} role="alert">
          <div className={styles.errorContent}>
            <AlertTriangle size={14} aria-hidden />
            <span>{error}</span>
            {pendingFile && (
              <span className={styles.errorFile}>{pendingFile.name}</span>
            )}
          </div>
          {pendingFile && (
            <button className={styles.retryButton} onClick={handleRetry}>
              <RotateCcw size={13} aria-hidden />
              Tekrar dene
            </button>
          )}
        </div>
      )}
    </div>
  )
}
