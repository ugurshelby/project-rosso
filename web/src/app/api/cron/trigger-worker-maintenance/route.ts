import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { dispatchWorkerEvent } from '@/lib/worker/dispatch'
import { requireCronSecret } from '@/lib/security/cron-auth'
import { validateJsonBody } from '@/lib/security/validate'

export const dynamic = 'force-dynamic'

/**
 * Supabase pg_cron Tetikli Worker Bakım Endpoint'i.
 *
 * 01-yillik-kontrolsuz-calisma-plani.md devamı (2026-09-16) —
 * `account_purge`/`mood_pkg`/`playlist_refresh` TypeScript'e taşındıktan
 * sonra bu route yalnızca `catalog_maintenance` (ISRC/kapak/sanatçı görsel
 * bakımı — Deezer/Last.fm/MusicBrainz, olgun Python kodu) için kaldı. Bu
 * route pg_cron'dan (`pg_net` üzerinden, `/api/cron/sync-spotify` ile aynı
 * desen) çağrılır ve GitHub `repository_dispatch` ile
 * worker repo'sunu (`WORKER_GITHUB_REPO`) uyandırır.
 *
 * NEDEN GitHub Actions'ın kendi `schedule:` tetikleyicisi DEĞİL: GitHub, 60
 * gün boyunca repoda hiç commit/push olmazsa zamanlanmış workflow'ları
 * otomatik durdurur. `repository_dispatch` bu kurala tabi değildir — asıl
 * zamanlayıcı burada, asla durmayan pg_cron'dur.
 *
 * Security: Diğer /api/cron/* route'larıyla aynı — Bearer CRON_SECRET.
 */
const VALID_TASKS = ['catalog_maintenance'] as const
const BodySchema = z.object({
  task: z.enum(VALID_TASKS),
})

export async function POST(req: NextRequest) {
  const auth = requireCronSecret(req, 'cron/trigger-worker-maintenance')
  if (!auth.ok) return auth.response

  const validation = await validateJsonBody(req, BodySchema)
  if (!validation.ok) return validation.response

  const { task } = validation.data
  await dispatchWorkerEvent('scheduled_maintenance', { task }, 'trigger_worker_maintenance')

  return NextResponse.json({ ok: true, task })
}
