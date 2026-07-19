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
  const base = process.env.WORKER_URL?.replace(/\/$/, '')
  if (!base) {
    return {
      state: 'unknown',
      reason: 'WORKER_URL tanımlı değil — durum sorgulanamıyor',
      latencyMs: null,
      url: null,
    }
  }

  const started = Date.now()
  try {
    const res = await fetch(`${base}/health/ready`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
    const latencyMs = Date.now() - started

    if (res.ok) {
      return {
        state: latencyMs > 2000 ? 'degraded' : 'up',
        reason:
          latencyMs > 2000
            ? `Ayakta ama yavaş (${latencyMs} ms) — DB veya servis baskı altında`
            : `Ayakta, DB erişimi doğrulandı (${latencyMs} ms)`,
        latencyMs,
        url: base,
      }
    }

    // 503 = servis ayakta ama DB'ye ulaşamıyor (health.py'deki not_ready dalı)
    if (res.status === 503) {
      return {
        state: 'degraded',
        reason: 'Servis ayakta ama DB bağlantısı YOK (503 not_ready)',
        latencyMs,
        url: base,
      }
    }

    return {
      state: 'down',
      reason: `Beklenmeyen yanıt: HTTP ${res.status}`,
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
        ? `Yanıt vermedi (5 sn zaman aşımı) — servis düşmüş olabilir`
        : `Ulaşılamadı: ${msg.slice(0, 120)}`,
      latencyMs,
      url: base,
    }
  }
}

export const WORKER_STATE_COLOR: Record<WorkerState, string> = {
  up: 'var(--admin-success, #22C55E)',
  degraded: 'var(--admin-warning, #F5A524)',
  down: 'var(--admin-error, #FF6B57)',
  unknown: 'var(--admin-text-dim, #71717A)',
}

export const WORKER_STATE_LABEL: Record<WorkerState, string> = {
  up: 'AYAKTA',
  degraded: 'YAVAŞ/KISMİ',
  down: 'DÜŞTÜ',
  unknown: 'BİLİNMİYOR',
}
