import 'server-only'

/**
 * D6 — Worker canlı durumu (2026-07-20).
 *
 * Plan "Railway canlı veri entegrasyonu" diyordu. İki yol vardı:
 *   (a) Railway GraphQL API — deploy durumu, log akışı. Ama **yeni bir gizli
 *       anahtar** (RAILWAY_TOKEN) gerektirir; Efendim uykuda, sır ekleyemem.
 *   (b) Worker'ın KENDİ `/health/ready` ucu — zaten canlı, ek sır yok,
 *       üstelik DB bağlantısını da doğruluyor.
 *
 * (b) seçildi: "servis ayakta mı + DB'ye ulaşıyor mu" sorusunu doğrudan
 * cevaplıyor ve panelin asıl işi bu. Railway'e özgü meta veri (deploy id,
 * commit) gerekirse RAILWAY_TOKEN eklendiğinde ayrı bir tur.
 *
 * ⚠ D1-D4 dersi: ulaşılamamak "bilinmiyor" demektir, "çalışıyor" değil.
 * Hata durumunda `unknown`/`down` döner — sessizce "ok" DÖNMEZ.
 */

export type WorkerState = 'up' | 'degraded' | 'down' | 'unknown'

export interface WorkerHealth {
  state: WorkerState
  reason: string
  /** Yanıt süresi (ms) — yavaşlama erken uyarısı. */
  latencyMs: number | null
  url: string | null
}

export async function getWorkerHealth(): Promise<WorkerHealth> {
  const base = (
    process.env.WORKER_URL ||
    process.env.NEXT_PUBLIC_WORKER_URL ||
    process.env.ROSSO_WORKER_URL
  )?.replace(/\/$/, '')

  if (!base) {
    return {
      state: 'unknown',
      reason: 'WORKER_URL is not set — add WORKER_URL in env to monitor live worker',
      latencyMs: null,
      url: null,
    }
  }

  const started = Date.now()
  try {
    // Önce /health/ready dene, 404 ise /health'e düş
    let res = await fetch(`${base}/health/ready`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    }).catch(() => null)

    if (!res || res.status === 404) {
      res = await fetch(`${base}/health`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      })
    }

    const latencyMs = Date.now() - started

    if (res.ok) {
      return {
        state: latencyMs > 2000 ? 'degraded' : 'up',
        reason:
          latencyMs > 2000
            ? `Up but slow (${latencyMs} ms) — DB or service under pressure`
            : `Up, DB access confirmed (${latencyMs} ms)`,
        latencyMs,
        url: base,
      }
    }

    // 503 = servis ayakta ama DB'ye ulaşamıyor (health.py'deki not_ready dalı)
    if (res.status === 503) {
      return {
        state: 'degraded',
        reason: 'Service is up but has NO DB connection (503 not_ready)',
        latencyMs,
        url: base,
      }
    }

    return {
      state: 'down',
      reason: `Unexpected response: HTTP ${res.status}`,
      latencyMs,
      url: base,
    }
  } catch (err) {
    const latencyMs = Date.now() - started
    const msg = err instanceof Error ? err.message : String(err)
    // Zaman aşımı ve ağ hatası ayrımı — teşhis için önemli
    const timedOut = msg.includes('timeout') || msg.includes('abort')
    return {
      state: timedOut ? 'down' : 'unknown',
      reason: timedOut
        ? `No response (5s timeout) — the service may be down`
        : `Unreachable: ${msg.slice(0, 120)}`,
      latencyMs,
      url: base,
    }
  }
}

export const WORKER_STATE_COLOR: Record<WorkerState, string> = {
  up: 'var(--admin-ok, #3fbf7f)',
  degraded: 'var(--admin-warn, #d9a441)',
  down: 'var(--admin-err, #e06c5f)',
  unknown: 'var(--admin-text-dim, #8b949c)',
}

export const WORKER_STATE_LABEL: Record<WorkerState, string> = {
  up: 'ACTIVE',
  degraded: 'DEGRADED',
  down: 'DOWN',
  unknown: 'NOT SET',
}
