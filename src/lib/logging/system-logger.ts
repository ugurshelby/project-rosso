import 'server-only'
import { createServiceClient } from '@/lib/supabase/server'

export type LogSeverity = 'info' | 'warn' | 'error' | 'critical'

export interface LogEntry {
  userId?: string
  operation: string
  platform?: string
  errorCode?: string
  errorMessage?: string
  severity?: LogSeverity
  relatedId?: string
  metadata?: Record<string, unknown>
}

/**
 * system_logs tablosuna yazar.
 * Fire-and-forget: log yazma başarısız olsa bile ana iş akışı etkilenmez.
 * ip_addr asla yazılmaz.
 */
export async function systemLog(entry: LogEntry): Promise<void> {
  try {
    const service = await createServiceClient()
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (service as any).from('system_logs').insert({
      user_id: entry.userId ?? null,
      operation: entry.operation,
      platform: entry.platform ?? null,
      error_code: entry.errorCode ?? null,
      error_message: entry.errorMessage ?? null,
      severity: entry.severity ?? 'info',
      related_id: entry.relatedId ?? null,
      metadata: entry.metadata ?? null,
    })
  } catch {
    // Log yazma asla ana akışı bloke etmez veya çöktürmez
    console.error('[system-logger] Failed to write log — continuing')
  }
}
