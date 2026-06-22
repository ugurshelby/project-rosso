'use client'

import { useRef, useState, useEffect } from 'react'
import { Upload, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProgressRing } from '@/components/export/progress-ring'
import { useExportProgress, progressPercent } from '@/lib/export/use-export-progress'
import { useToast } from '@/components/ui/toast'
import styles from './spotify-export.module.css'

export function SpotifyExport() {
  const [jobId, setJobId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [deleteTimer, setDeleteTimer] = useState<ReturnType<typeof setTimeout> | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteCountdown, setDeleteCountdown] = useState(5)
  const inputRef = useRef<HTMLInputElement>(null)
  const { toast } = useToast()

  const job = useExportProgress(jobId)
  const percent = progressPercent(job)
  const completed = job?.status === 'completed'

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (deleteTimer) clearTimeout(deleteTimer)
    }
  }, [deleteTimer])

  // Handle countdown timer
  useEffect(() => {
    if (!deleting || deleteCountdown <= 0) return

    const timer = setTimeout(() => {
      setDeleteCountdown((prev) => prev - 1)
    }, 1000)

    return () => clearTimeout(timer)
  }, [deleting, deleteCountdown])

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

  function formatDate(dateString: string | null | undefined): string {
    if (!dateString) return 'Bilinmiyor'
    const date = new Date(dateString)
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }
    return date.toLocaleDateString('tr-TR', options)
  }

  async function handleFile(file: File) {
    setError(null)
    setUploading(true)
    const form = new FormData()
    form.append('file', file)
    try {
      const res = await fetch('/api/export/upload', { method: 'POST', body: form })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error ?? 'Yükleme başarısız — tekrar dene.')
        return
      }
      setJobId(data.jobId)
    } catch {
      setError('Bağlantı kurulamadı — tekrar dene.')
    } finally {
      setUploading(false)
    }
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  // İşleme sürüyorsa veya bitti → progress göster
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

            <div className={styles.summaryCard}>
              <div className={styles.summarySection}>
                <div className={styles.summaryTitle}>
                  {job?.file_name ? 'Dosya adı' : 'Export'}
                </div>
                <div className={styles.summaryValue}>
                  {job?.file_name ? job.file_name.replace('.zip', '') : 'Spotify Export'}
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

              <div className={styles.summaryMeta}>
                Tamamlandı: {formatDate(job?.completed_at)}
              </div>

              <div className={styles.summaryActions}>
                <Button variant="secondary" onClick={() => setJobId(null)}>
                  Yeni dosya yükle
                </Button>
                <Button
                  variant="danger"
                  onClick={handleDeleteRequest}
                  disabled={deleting}
                >
                  Verileri sil
                </Button>
              </div>
            </div>

            {deleting && (
              <div className={styles.undoBanner}>
                <span className={styles.undoBannerText}>
                  Veriler {deleteCountdown} saniye içinde silinecek
                </span>
                <button
                  className={styles.undoButton}
                  onClick={handleUndoDelete}
                  aria-label="Silme işlemini iptal et"
                >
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

  // Upload alanı
  return (
    <div>
      <div
        className={dragOver ? styles.dropzoneActive : styles.dropzone}
        onDragOver={(e) => {
          e.preventDefault()
          setDragOver(true)
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click()
        }}
        aria-label="Spotify export ZIP yükle"
      >
        <Upload size={32} strokeWidth={1.5} className={styles.dropIcon} aria-hidden />
        <p className={styles.dropText}>
          {uploading ? 'Yükleniyor…' : 'Spotify export ZIP’ini buraya bırak'}
        </p>
        <p className={styles.dropHint}>veya tıklayıp seç · max 500 MB</p>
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
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
