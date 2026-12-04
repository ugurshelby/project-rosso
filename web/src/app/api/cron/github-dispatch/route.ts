import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { requireCronSecret } from '@/lib/security/cron-auth'
import { validateJsonBody } from '@/lib/security/validate'
import { systemLog } from '@/lib/logging/system-logger'

export const dynamic = 'force-dynamic'
export const maxDuration = 30

const BodySchema = z.object({
  eventType: z.enum(['db_yedek', 'saglik_alarm', 'saglik_duzeldi']),
  clientPayload: z.record(z.string(), z.unknown()).optional(),
})

/**
 * Supabase pg_cron (`invoke_db_yedek`, `saglik_kontrolu`) için GitHub
 * repository_dispatch köprüsü.
 *
 * Vault'taki `saglik_github_token` tanımlı değilse veya süresi dolduğunda
 * Vercel'deki güncel `WORKER_GITHUB_PAT` + `WORKER_GITHUB_REPO` üzerinden
 * aylık DB yedeği ve GitHub sağlık/token alarmlarını kesintisiz tetikler.
 */
export async function POST(req: NextRequest): Promise<NextResponse> {
  const auth = requireCronSecret(req, 'cron/github-dispatch')
  if (!auth.ok) return auth.response

  const validation = await validateJsonBody(req, BodySchema)
  if (!validation.ok) return validation.response

  const pat = process.env.WORKER_GITHUB_PAT
  const repo = process.env.WORKER_GITHUB_REPO
  if (!pat || !/^\S+$/.test(pat) || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    void systemLog({
      operation: 'cron/github-dispatch',
      severity: 'error',
      errorCode: 'GITHUB_DISPATCH_MISCONFIGURED',
      errorMessage: 'WORKER_GITHUB_PAT veya WORKER_GITHUB_REPO eksik/geçersiz.',
    })
    return NextResponse.json(
      { error: 'Server misconfiguration: GitHub dispatch credentials missing' },
      { status: 500 },
    )
  }

  const { eventType, clientPayload } = validation.data
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${pat}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'rosso-cron-github-dispatch',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        event_type: eventType,
        client_payload: clientPayload ?? {},
      }),
      signal: AbortSignal.timeout(10_000),
    })

    if (!res.ok) {
      void systemLog({
        operation: 'cron/github-dispatch',
        severity: 'error',
        errorCode: `github_dispatch_${res.status}`,
        errorMessage: `GitHub repository_dispatch başarısız: HTTP ${res.status}`,
        metadata: { eventType, repo },
      })
      return NextResponse.json(
        { ok: false, error: `GitHub returned HTTP ${res.status}` },
        { status: 502 },
      )
    }

    return NextResponse.json({ ok: true, eventType, repo })
  } catch (err) {
    void systemLog({
      operation: 'cron/github-dispatch',
      severity: 'error',
      errorCode: 'github_dispatch_network',
      errorMessage: err instanceof Error ? err.message : String(err),
      metadata: { eventType, repo },
    })
    return NextResponse.json({ ok: false, error: 'GitHub network error' }, { status: 502 })
  }
}
