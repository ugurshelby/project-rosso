import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { systemLog } from '@/lib/observability/logger'
import { validateJsonBody } from '@/lib/security/validate'

/**
 * Client-side hata sınırlarından (error.tsx) gelen hataları structured
 * logger'a iletir. `server-only` logger client'tan çağrılamadığı için bu ince
 * köprü route kullanılır. PII redaction logger'da uygulanır.
 */
const BodySchema = z.object({
  message: z.string().max(2000),
  digest: z.string().max(200).optional(),
  path: z.string().max(500).optional(),
})

export async function POST(request: NextRequest) {
  const validation = await validateJsonBody(request, BodySchema)
  if (!validation.ok) return validation.response

  const { message, digest, path } = validation.data

  void systemLog({
    operation: 'client_error_boundary',
    severity: 'error',
    errorCode: digest ? `DIGEST_${digest}` : 'CLIENT_ERROR',
    errorMessage: message,
    metadata: { path },
  })

  return NextResponse.json({ ok: true })
}
