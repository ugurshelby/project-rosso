'use client'

import { useRef, useState } from 'react'
import { Upload, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProgressRing } from '@/components/export/progress-ring'
import { useExportProgress, progressPercent } from '@/lib/export/use-export-progress'
import styles from './spotify-export.module.css'

export function SpotifyExport() {
  const [jobId, setJobId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const job = useExportProgress(jobId)
  const percent = progressPercent(job)
  const completed = job?.status === 'completed'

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
            <p>
              <strong>{job?.matched_events?.toLocaleString('tr') ?? 0}</strong> şarkı eşleşti
              {job?.skipped_events ? `, ${job.skipped_events.toLocaleString('tr')} atlandı` : ''}.
            </p>
            <Button variant="secondary" onClick={() => setJobId(null)}>
              Yeni dosya yükle
            </Button>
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
