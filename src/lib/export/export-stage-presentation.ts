import type { ExportJobState } from '@/lib/export/use-export-progress'
import { progressPercent } from '@/lib/export/use-export-progress'

export type ExportProgressMode = 'queued' | 'indeterminate' | 'determinate'

export type ExportStagePresentation = {
  headline: string
  detail: string
  mode: ExportProgressMode
  percent: number
  countLabel: string | null
}

/** Worker pipeline_step → kullanıcıya Türkçe aşama etiketi. Bilinmeyen adım jargonsuz kalır. */
const STEP_HEADLINES: Record<string, string> = {
  queued: 'Sıraya alındı',
  parsing: 'Dinleme kayıtları okunuyor',
  inserting_tracks: 'Şarkılar eşleştiriliyor',
  matching_events: 'Kayıtlar yazılıyor',
  isrc_backfill: 'Eksik kayıtlar tamamlanıyor',
  genre_enrichment: 'Son dokunuşlar',
  enrichment_done: 'Tamamlanıyor',
  completed: 'Tamamlanıyor',
}

function formatCount(processed: number, total: number): string {
  return `${processed.toLocaleString('tr-TR')} / ${total.toLocaleString('tr-TR')} kayıt`
}

/**
 * Export işleme ekranı için dürüst aşama metni.
 * Sahte yüzde yok: total_events yokken indeterminate; varsa gerçek oran.
 */
export function exportStagePresentation(job: ExportJobState | null): ExportStagePresentation {
  if (!job) {
    return {
      headline: 'Hazırlanıyor…',
      detail: 'Yüklemen kontrol ediliyor.',
      mode: 'indeterminate',
      percent: 0,
      countLabel: null,
    }
  }

  if (job.status === 'queued') {
    return {
      headline: 'Sıraya alındı',
      detail: 'Yüklemen alındı, işleme birazdan başlayacak.',
      mode: 'queued',
      percent: 0,
      countLabel: null,
    }
  }

  const stepKey = job.pipeline_step?.trim().toLowerCase() ?? ''
  const headline =
    (stepKey && STEP_HEADLINES[stepKey]) ||
    (job.total_events && job.total_events > 0 ? 'Eşleştiriliyor' : 'Verilerin analiz ediliyor')

  const detail =
    'Bu işlem biraz sürebilir — tamamlandığında burada göreceksin. Sayfadan ayrılabilirsin.'

  if (job.total_events && job.total_events > 0) {
    const processed = job.processed_events ?? 0
    return {
      headline,
      detail,
      mode: 'determinate',
      percent: progressPercent(job),
      countLabel: formatCount(processed, job.total_events),
    }
  }

  return {
    headline,
    detail,
    mode: 'indeterminate',
    percent: 0,
    countLabel: null,
  }
}
