'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { ExportJob } from '@/types/database'

export type ExportJobState = Pick<
  ExportJob,
  | 'id'
  | 'status'
  | 'total_events'
  | 'processed_events'
  | 'matched_events'
  | 'skipped_events'
  | 'error_count'
  | 'error_message'
  | 'file_name'
  | 'completed_at'
>

/**
 * Belirli bir export job'ının ilerlemesini Realtime ile izler.
 * RLS sayesinde yalnızca kullanıcının kendi job'u görünür.
 */
export function useExportProgress(jobId: string | null): ExportJobState | null {
  const [job, setJob] = useState<ExportJobState | null>(null)

  useEffect(() => {
    if (!jobId) return
    const supabase = createClient()
    let cancelled = false

    // İlk durumu çek
    void supabase
      .from('export_jobs')
      .select(
        'id, status, total_events, processed_events, matched_events, skipped_events, error_count, error_message, file_name, completed_at'
      )
      .eq('id', jobId)
      .single()
      .then(({ data }) => {
        if (!cancelled && data) setJob(data as ExportJobState)
      })

    // Realtime: bu job satırındaki güncellemeleri dinle
    const channel = supabase
      .channel(`export_job_${jobId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'export_jobs', filter: `id=eq.${jobId}` },
        (payload) => {
          if (!cancelled) setJob(payload.new as ExportJobState)
        }
      )
      .subscribe()

    return () => {
      cancelled = true
      void supabase.removeChannel(channel)
    }
  }, [jobId])

  // jobId yokken eski job sızmasın (türetilmiş — effect'te setState yok)
  return jobId ? job : null
}

/** İlerleme yüzdesi (0-100). total yoksa 0. */
export function progressPercent(job: ExportJobState | null): number {
  if (!job || !job.total_events) return job?.status === 'completed' ? 100 : 0
  return Math.round(((job.processed_events ?? 0) / job.total_events) * 100)
}
