import 'server-only'
import { NextResponse, type NextRequest } from 'next/server'
import { timingSafeEqualString } from '@/lib/security/timing-safe-equal'
import { systemLog } from '@/lib/logging/system-logger'

export type CronAuthResult = { ok: true } | { ok: false; response: NextResponse }

/**
 * Cron route'ları için fail-closed Bearer CRON_SECRET doğrulaması.
 * - CRON_SECRET tanımlı değilse 500 döner (asla başka bir sırra düşmez).
 * - Sabit zamanlı karşılaştırma (timingSafeEqualString) kullanır; trim/normalizasyon yapmaz.
 */
export function requireCronSecret(req: NextRequest, routeName: string): CronAuthResult {
  const expectedSecret = process.env.CRON_SECRET
  if (!expectedSecret || !/^\S+$/.test(expectedSecret)) {
    void systemLog({
      operation: routeName,
      severity: 'error',
      errorCode: 'CRON_SECRET_MISSING',
      errorMessage: `[${routeName}] Server misconfiguration: CRON_SECRET is missing.`,
    })
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Server misconfiguration: CRON_SECRET missing' },
        { status: 500 },
      ),
    }
  }

  const authHeader = req.headers.get('authorization')
  if (!authHeader || !timingSafeEqualString(authHeader, `Bearer ${expectedSecret}`)) {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }

  return { ok: true }
}
